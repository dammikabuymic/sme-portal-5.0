import { getNeonSql, isUseNeon, logSanitizedEvent } from '../../kernel';
import { EdgeAuthService, AdminUser } from '../../../services/authService';
import { ChangePasswordResult } from './iamTypes';
import { hashPassword, verifyPassword } from './iamCrypto';
import { validatePasswordPolicy, getPasswordExpiryDays, checkPasswordHistory } from './iamPolicy';
import { memoryUsers, memoryPasswordHistory, failedLoginAttempts } from './iamMemoryStore';
import { isProductionEnvironment } from '../../core/environment';
import { generatePasswordHistoryId } from '../../../utils/idGenerator';
import { stampEnvOverrideFingerprintForUser } from './iamEnvOverrideSpecs';

/**
 * User-initiated or mandatory first-login password change.
 */
export async function changePassword(
  userIdOrEmail: string,
  currentPassword: string,
  newPassword: string,
  confirmPassword?: string,
  contextEnv?: any
): Promise<ChangePasswordResult> {
  const confirmed = confirmPassword !== undefined ? confirmPassword : newPassword;
  if (!currentPassword || !newPassword || !confirmed) {
    return { success: false, error: 'Current password, new password, and confirmation are all required.' };
  }

  if (newPassword !== confirmed) {
    return { success: false, error: 'New password and confirmation do not match.' };
  }

  const sql = getNeonSql();
  let userRecord: any = null;
  const normIdentifier = userIdOrEmail.toLowerCase().trim();
  const isProd = isProductionEnvironment(contextEnv);

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT id, tenant_id, email, name, role, password_hash, must_change_password, is_active,
               failed_login_attempts, locked_until
        FROM users 
        WHERE id = ${userIdOrEmail} OR LOWER(TRIM(email)) = ${normIdentifier} 
        ORDER BY COALESCE(is_active, TRUE) DESC, updated_at DESC NULLS LAST, id ASC
        LIMIT 1;
      `;
      if (rows && rows.length > 0) {
        userRecord = rows[0];
      }
    } catch (err: any) {
      if (isProd || isUseNeon()) {
        throw new Error('FAIL_CLOSED: Authoritative database error during password update: ' + err.message);
      }
    }
  } else if (!isProd && !isUseNeon()) {
    for (const u of memoryUsers.values()) {
      if (u.id === userIdOrEmail || u.email.toLowerCase().trim() === normIdentifier) {
        userRecord = u;
        break;
      }
    }
  } else {
    throw new Error('FAIL_CLOSED: Authoritative database connection is required for password changes.');
  }

  if (!userRecord) {
    return { success: false, error: 'User account not found.' };
  }

  if (userRecord.is_active === false) {
    return { success: false, error: 'Account is deactivated. Please contact an administrator.' };
  }

  const emailKey = String(userRecord.email || normIdentifier).toLowerCase().trim();
  const attemptInfo = failedLoginAttempts.get(emailKey);
  if (attemptInfo && attemptInfo.lockedUntil > Date.now()) {
    const remainingMins = Math.ceil((attemptInfo.lockedUntil - Date.now()) / 60000);
    return {
      success: false,
      error: `Account is temporarily locked due to multiple failed verification attempts. Please try again in ${remainingMins} minute(s).`
    };
  }
  if (userRecord.locked_until && new Date(userRecord.locked_until).getTime() > Date.now()) {
    const remainingMins = Math.ceil((new Date(userRecord.locked_until).getTime() - Date.now()) / 60000);
    return {
      success: false,
      error: `Account is temporarily locked due to multiple failed verification attempts. Please try again in ${remainingMins} minute(s).`
    };
  }

  const policy = validatePasswordPolicy(newPassword, currentPassword, {
    email: userRecord.email,
    name: userRecord.name
  });
  if (!policy.valid) {
    return { success: false, error: policy.error };
  }

  const userId = userRecord.id;

  // Verify current password strictly against database record hash
  const isCurrentValid = await verifyPassword(currentPassword, userRecord.password_hash);
  if (!isCurrentValid) {
    const prevAttempts = Math.max(Number(userRecord.failed_login_attempts) || 0, Number(attemptInfo?.count) || 0);
    const curAttempts = prevAttempts + 1;
    if (curAttempts >= 5) {
      const lockedUntilMs = Date.now() + 15 * 60 * 1000;
      failedLoginAttempts.set(emailKey, { count: curAttempts, lockedUntil: lockedUntilMs });
      const memRec = memoryUsers.get(emailKey);
      if (memRec) {
        memRec.failed_login_attempts = curAttempts;
        memRec.locked_until = new Date(lockedUntilMs);
      }
      if (sql && isUseNeon()) {
        try {
          await sql`
            UPDATE users
            SET failed_login_attempts = ${curAttempts},
                locked_until = ${new Date(lockedUntilMs).toISOString()}
            WHERE id = ${userId};
          `;
        } catch {}
      }
      logSanitizedEvent('warn', 'password_change_lockout', `Account ${userId} temporarily locked due to failed current password attempts`, { userId, role: userRecord.role });
      return {
        success: false,
        error: 'Account is temporarily locked due to 5 consecutive failed verification attempts. Please try again in 15 minutes.'
      };
    }

    failedLoginAttempts.set(emailKey, { count: curAttempts, lockedUntil: 0 });
    const memRec = memoryUsers.get(emailKey);
    if (memRec) {
      memRec.failed_login_attempts = curAttempts;
    }
    if (sql && isUseNeon()) {
      try {
        await sql`
          UPDATE users
          SET failed_login_attempts = ${curAttempts}
          WHERE id = ${userId};
        `;
      } catch {}
    }
    return {
      success: false,
      error: `Current password verification failed. Attempt ${curAttempts} of 5 before account lockout.`
    };
  }

  // Check history (passwords used within the last 1 year cannot be reused)
  const isHistoryClean = await checkPasswordHistory(userId, newPassword, userRecord.password_hash);
  if (!isHistoryClean) {
    return { success: false, error: 'You cannot reuse your current password or any password used within the last 1 year. Please choose a new, unique password.' };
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

        // Retain password history for at least 1 year (delete only entries older than 1 year)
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

      // Authoritative read-back verification to ensure the new password and flag persisted in DB
      const verifiedRows = await sql`
        SELECT id, password_hash, must_change_password
        FROM users
        WHERE id = ${userId} OR LOWER(TRIM(email)) = ${emailKey}
        ORDER BY COALESCE(is_active, TRUE) DESC, updated_at DESC NULLS LAST, id ASC
        LIMIT 1;
      `;
      const verifiedRow = Array.isArray(verifiedRows) && verifiedRows.length > 0 ? verifiedRows[0] : null;
      if (!verifiedRow || verifiedRow.password_hash !== newHash || verifiedRow.must_change_password !== false) {
        throw new Error('Password update could not be verified in authoritative database.');
      }
    } catch (err: any) {
      throw new Error('FAIL_CLOSED: Failed to persist password change to database: ' + err.message);
    }
  } else if (isProd || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to persist password changes.');
  }

  const hist = memoryPasswordHistory.get(userId) || [];
  hist.unshift({ hash: oldHash, createdAt: Date.now() });
  const oneYearAgoMs = Date.now() - 365 * 86400 * 1000;
  const prunedHist = hist.filter(item => {
    const t = typeof item === 'string' ? Date.now() : item.createdAt;
    return t >= oneYearAgoMs;
  });
  memoryPasswordHistory.set(userId, prunedHist);
  if (userRecord.email) {
    const emailKey = userRecord.email.toLowerCase().trim();
    memoryPasswordHistory.set(emailKey, prunedHist);
    failedLoginAttempts.delete(emailKey);
  }

  userRecord.password_hash = newHash;
  userRecord.must_change_password = false;
  userRecord.password_changed_at = new Date();
  userRecord.password_expires_at = newExpiresAt;

  const memUser = memoryUsers.get(userRecord.email?.toLowerCase().trim());
  if (memUser) {
    memUser.password_hash = newHash;
    memUser.must_change_password = false;
    memUser.password_changed_at = new Date();
    memUser.password_expires_at = newExpiresAt;
    memUser.failed_login_attempts = 0;
    memUser.locked_until = null;
  }

  logSanitizedEvent('info', 'password_change_success', `User ${userId} successfully changed their password`, {
    userId,
    tenantId: userRecord.tenant_id,
    role: userRecord.role
  });

  const freshPayload: AdminUser = {
    id: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
    role: userRecord.role,
    tenantId: userRecord.tenant_id,
    mustChangePassword: false
  };
  const freshToken = await EdgeAuthService.generateToken(freshPayload, contextEnv);

  // Notify Central Password Management Adapter if configured
  try {
    const { CentralPasswordAdapter } = await import('../centralPasswordAdapter');
    await CentralPasswordAdapter.dispatchEvent({
      eventType: 'PASSWORD_UPDATED',
      userId: userRecord.id,
      userEmail: userRecord.email,
      userRole: userRecord.role,
      performedBy: userRecord.email,
      tenantId: userRecord.tenant_id || 'default-tenant'
    });
  } catch (cpErr: any) {
    console.warn('[IAMPasswordOps] Central password adapter change notice:', cpErr.message);
  }

  // Stamp env override fingerprint so restarts do not overwrite user-updated DB password
  try {
    await stampEnvOverrideFingerprintForUser(userRecord.email, userRecord.role, isUseNeon() ? sql : null, contextEnv);
  } catch (stampErr: any) {
    console.warn('[IAMPasswordOps] Error stamping env override fingerprint:', stampErr?.message);
  }

  return {
    success: true,
    token: freshToken,
    user: {
      id: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
      role: userRecord.role,
      tenantId: userRecord.tenant_id,
      mustChangePassword: false
    },
    message: 'Password has been changed successfully.'
  };
}
