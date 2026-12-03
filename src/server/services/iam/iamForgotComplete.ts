import { getNeonSql, isUseNeon, logSanitizedEvent } from '../../kernel';
import { EdgeAuthService, AdminUser } from '../../../services/authService';
import { hashPassword } from './iamCrypto';
import { validatePasswordPolicy, checkPasswordHistory, getPasswordExpiryDays } from './iamPolicy';
import { memoryUsers, memoryPasswordHistory, failedLoginAttempts } from './iamMemoryStore';
import { isProductionEnvironment } from '../../core/environment';
import { generatePasswordHistoryId } from '../../../utils/idGenerator';
import { forgotPasswordRequests, verifySuperAdminMasterSecret } from './iamForgotStore';

/**
 * Completes password reset after code verification.
 * Enforces strong password policy and ensures new password does not match any password used in the past 1 year.
 */
export async function completePasswordReset(
  rawEmail: string,
  resetToken: string,
  newPassword: string,
  confirmPassword: string,
  portalType: 'customer' | 'admin' | 'superadmin' = 'customer',
  masterSecret?: string,
  contextEnv?: any
): Promise<{ success: boolean; message?: string; token?: string; error?: string }> {
  if (!rawEmail || !resetToken || !newPassword || !confirmPassword) {
    return { success: false, error: 'All fields are required to complete password reset.' };
  }

  if (newPassword !== confirmPassword) {
    return { success: false, error: 'New password and confirmation do not match.' };
  }

  const email = rawEmail.toLowerCase().trim();
  const record = forgotPasswordRequests.get(email);

  if (!record || record.resetToken !== resetToken) {
    return { success: false, error: 'Invalid or expired password reset session. Please start over.' };
  }

  if (Date.now() > record.expiresAt) {
    forgotPasswordRequests.delete(email);
    return { success: false, error: 'Reset session has expired. Please request a new code.' };
  }

  // SuperAdmin Master Secret Re-verification
  if (record.role === 'SuperAdmin' || portalType === 'superadmin') {
    if (!verifySuperAdminMasterSecret(masterSecret, contextEnv)) {
      return {
        success: false,
        error: 'Security Restriction: Super Admin reset requires a valid Platform Master Recovery Secret.'
      };
    }
  }

  // Validate Password Complexity Policy
  const policy = validatePasswordPolicy(newPassword, undefined, { email });
  if (!policy.valid) {
    return { success: false, error: policy.error };
  }

  // Lookup Current User
  const sql = getNeonSql();
  let userRecord: any = null;
  const isProd = isProductionEnvironment(contextEnv);

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT id, tenant_id, email, name, role, password_hash, is_active
        FROM users
        WHERE LOWER(TRIM(email)) = ${email}
        ORDER BY COALESCE(is_active, TRUE) DESC, updated_at DESC NULLS LAST, id ASC
        LIMIT 1;
      `;
      if (rows && rows.length > 0) {
        userRecord = rows[0];
      }
    } catch (err: any) {
      if (isProd || isUseNeon()) {
        throw new Error('FAIL_CLOSED: Authoritative database error during password reset completion: ' + err.message);
      }
      console.warn('[IAMForgotOps] DB lookup error:', err.message);
    }
  } else if (isProd || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to complete password reset.');
  }

  if (!userRecord && !isProd && !isUseNeon()) {
    userRecord = memoryUsers.get(email);
  }

  if (!userRecord) {
    return { success: false, error: 'Target user account not found.' };
  }

  if (userRecord.is_active === false) {
    return { success: false, error: 'Account is deactivated. Please contact an administrator.' };
  }

  const contextPolicy = validatePasswordPolicy(newPassword, undefined, {
    email: userRecord.email || email,
    name: userRecord.name
  });
  if (!contextPolicy.valid) {
    return { success: false, error: contextPolicy.error };
  }

  const userId = userRecord.id;

  // Enforce 1-Year Password History
  const isHistoryClean = await checkPasswordHistory(userId, newPassword, userRecord.password_hash);
  if (!isHistoryClean) {
    return {
      success: false,
      error: 'You cannot reuse your current password or any password used within the last 1 year. Please choose a new, unique password.'
    };
  }

  const oldHash = userRecord.password_hash;
  const newHash = await hashPassword(newPassword);

  const expiryDays = await getPasswordExpiryDays();
  const newExpiresAt = expiryDays > 0 ? new Date(Date.now() + expiryDays * 86400 * 1000) : null;
  const newExpiresAtIso = newExpiresAt ? newExpiresAt.toISOString() : null;

  if (sql && isUseNeon()) {
    try {
      const historyId = generatePasswordHistoryId();
      if (typeof sql.transaction === 'function') {
        await sql.transaction([
          sql`
            INSERT INTO password_history (id, user_id, password_hash, created_at)
            VALUES (${historyId}, ${userId}, ${oldHash}, CURRENT_TIMESTAMP);
          `,
          sql`
            DELETE FROM password_history
            WHERE user_id = ${userId}
              AND created_at < NOW() - INTERVAL '1 year';
          `,
          sql`
            UPDATE users
            SET password_hash = ${newHash},
                must_change_password = FALSE,
                password_changed_at = CURRENT_TIMESTAMP,
                password_expires_at = ${newExpiresAtIso},
                failed_login_attempts = 0,
                locked_until = NULL,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ${userId};
          `
        ]);
      } else {
        await sql`
          INSERT INTO password_history (id, user_id, password_hash, created_at)
          VALUES (${historyId}, ${userId}, ${oldHash}, CURRENT_TIMESTAMP);
        `;

        await sql`
          DELETE FROM password_history
          WHERE user_id = ${userId}
            AND created_at < NOW() - INTERVAL '1 year';
        `;

        await sql`
          UPDATE users
          SET password_hash = ${newHash},
              must_change_password = FALSE,
              password_changed_at = CURRENT_TIMESTAMP,
              password_expires_at = ${newExpiresAtIso},
              failed_login_attempts = 0,
              locked_until = NULL,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${userId};
        `;
      }
    } catch (err: any) {
      if (isProd || isUseNeon()) {
        throw new Error('FAIL_CLOSED: Failed to persist password reset to database: ' + err.message);
      }
      console.warn('[IAMForgotOps] Failed to persist reset to DB:', err.message);
    }
  } else if (isProd || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to persist password reset.');
  }

  // Update In-Memory Records & 1-Year History
  const hist = memoryPasswordHistory.get(userId) || [];
  hist.unshift({ hash: oldHash, createdAt: Date.now() });
  const oneYearAgoMs = Date.now() - 365 * 86400 * 1000;
  const prunedHist = hist.filter(item => {
    const t = typeof item === 'string' ? Date.now() : item.createdAt;
    return t >= oneYearAgoMs;
  });
  memoryPasswordHistory.set(userId, prunedHist);
  memoryPasswordHistory.set(email, prunedHist);

  userRecord.password_hash = newHash;
  userRecord.must_change_password = false;
  userRecord.password_changed_at = new Date();
  userRecord.password_expires_at = newExpiresAt;

  const memUser = memoryUsers.get(email);
  if (memUser) {
    memUser.password_hash = newHash;
    memUser.must_change_password = false;
    memUser.password_changed_at = new Date();
    memUser.password_expires_at = newExpiresAt;
    memUser.failed_login_attempts = 0;
    memUser.locked_until = null;
  }
  failedLoginAttempts.delete(email);

  forgotPasswordRequests.delete(email);

  logSanitizedEvent('info', 'password_reset_completed', `Password reset completed for ${record.role} account`, {
    userId,
    role: record.role
  });

  const tokenPayload: AdminUser = {
    id: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
    role: userRecord.role,
    tenantId: userRecord.tenant_id,
    mustChangePassword: false
  };
  const token = await EdgeAuthService.generateToken(tokenPayload, contextEnv);

  try {
    const { stampEnvOverrideFingerprintForUser } = await import('./iamEnvOverride');
    await stampEnvOverrideFingerprintForUser(userRecord.email, userRecord.role, isUseNeon() ? sql : null, contextEnv);
  } catch (stampErr: any) {
    console.warn('[IAMForgotOps] Error stamping env override fingerprint:', stampErr?.message);
  }

  return {
    success: true,
    message: 'Your password has been successfully reset. You may now continue with your new credentials.',
    token
  };
}
