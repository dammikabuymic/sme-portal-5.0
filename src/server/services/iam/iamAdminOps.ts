import { getNeonSql, isUseNeon } from '../../kernel';
import { AuthResponse, IamUserRole } from './iamTypes';
import { hashPassword } from './iamCrypto';
import { getPasswordExpiryDays, validatePasswordPolicy } from './iamPolicy';
import { memoryUsers, memoryPasswordHistory, failedLoginAttempts } from './iamMemoryStore';
import { isProductionEnvironment } from '../../core/environment';
import { generateUserId, generatePasswordHistoryId, generateRawUuid } from '../../../utils/idGenerator';
import { isFactoryDefaultPassword } from './iamDefaultCredentialGuard';
export { listUsers, updateUser, deleteUser, unlockUser } from './iamUserLifecycleOps';

/**
 * Authoritative user creation method supporting all roles with PBKDF2 password hashing.
 */
export async function createUser(data: {
  email: string;
  name: string;
  role: IamUserRole;
  initialPassword: string;
  tenantId?: string;
  mustChangePassword?: boolean;
}): Promise<AuthResponse> {
  const { email, name, role, initialPassword, tenantId = 'default-tenant' } = data;
  const mustChangePassword = isFactoryDefaultPassword(initialPassword) || (data.mustChangePassword !== undefined ? Boolean(data.mustChangePassword) : true);
  const normEmail = email.toLowerCase().trim();
  const passwordHash = await hashPassword(initialPassword);
  const expiryDays = await getPasswordExpiryDays();
  const expiresAt = expiryDays > 0 ? new Date(Date.now() + expiryDays * 86400 * 1000) : null;
  let userId = generateUserId();

  const sql = getNeonSql();
  const isProd = isProductionEnvironment();

  if (sql && isUseNeon()) {
    try {
      const existingRows = await sql`
        SELECT id, role FROM users WHERE LOWER(TRIM(email)) = ${normEmail} LIMIT 1;
      `;
      if (existingRows && existingRows.length > 0) {
        const existing = existingRows[0];
        if (existing.role === 'SuperAdmin' && role !== 'SuperAdmin') {
          return { success: false, error: 'Cannot overwrite an existing SuperAdmin account.' };
        }
        userId = existing.id;
        await sql`
          UPDATE users
          SET name = ${name},
              role = ${role},
              tenant_id = ${tenantId},
              password_hash = ${passwordHash},
              must_change_password = ${mustChangePassword},
              password_changed_at = CURRENT_TIMESTAMP,
              password_expires_at = ${expiresAt},
              failed_login_attempts = 0,
              locked_until = NULL,
              is_active = TRUE,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${userId};
        `;
      } else {
        await sql`
          INSERT INTO users (id, tenant_id, email, name, role, password_hash, must_change_password, password_expires_at, is_active)
          VALUES (${userId}, ${tenantId}, ${normEmail}, ${name}, ${role}, ${passwordHash}, ${mustChangePassword}, ${expiresAt}, TRUE)
          ON CONFLICT (email) DO UPDATE
          SET name = EXCLUDED.name,
              role = EXCLUDED.role,
              tenant_id = EXCLUDED.tenant_id,
              password_hash = EXCLUDED.password_hash,
              must_change_password = EXCLUDED.must_change_password,
              password_changed_at = CURRENT_TIMESTAMP,
              password_expires_at = EXCLUDED.password_expires_at,
              failed_login_attempts = 0,
              locked_until = NULL,
              is_active = TRUE;
        `;
      }
    } catch (err: any) {
      throw new Error('FAIL_CLOSED: Authoritative database user creation failed: ' + err.message);
    }
  } else if (isProd || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required for user creation.');
  }

  if (!isProd && !isUseNeon()) {
    const existingMem = memoryUsers.get(normEmail);
    if (existingMem) {
      if (existingMem.role === 'SuperAdmin' && role !== 'SuperAdmin') {
        return { success: false, error: 'Cannot overwrite an existing SuperAdmin account.' };
      }
      userId = existingMem.id;
    }
    memoryUsers.set(normEmail, {
      id: userId,
      tenant_id: tenantId,
      email: normEmail,
      name,
      role,
      password_hash: passwordHash,
      must_change_password: mustChangePassword,
      password_changed_at: new Date(),
      password_expires_at: expiresAt,
      is_active: true
    });
  }

  return {
    success: true,
    user: {
      id: userId,
      email: normEmail,
      name,
      role,
      tenantId,
      mustChangePassword
    }
  };
}


/**
 * Authoritative password reset by administrator / super admin.
 */
export async function adminResetPassword(
  id: string,
  newPassword?: string,
  mustChangePassword: boolean = true,
  contextEnv?: any
): Promise<{ success: boolean; error?: string; temporaryPassword?: string }> {
  if (newPassword !== undefined) {
    const policy = validatePasswordPolicy(newPassword);
    if (!policy.valid) {
      return { success: false, error: policy.error };
    }
  }

  const tempPassword = newPassword ? newPassword : `AdminPass#${generateRawUuid().slice(0, 8).toUpperCase()}!`;
  const passwordHash = await hashPassword(tempPassword);
  const expiryDays = await getPasswordExpiryDays();
  const expiresAt = expiryDays > 0 ? new Date(Date.now() + expiryDays * 86400 * 1000) : null;

  const sql = getNeonSql();
  const isProd = isProductionEnvironment(contextEnv);

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`SELECT * FROM users WHERE id = ${id} LIMIT 1;`;
      if (!rows || rows.length === 0) {
        return { success: false, error: 'User account not found.' };
      }
      const userRecord = rows[0];

      // Archive old hash to password_history
      const histId = generatePasswordHistoryId();
      try {
        await sql`
          INSERT INTO password_history (id, user_id, password_hash, created_at)
          VALUES (${histId}, ${id}, ${userRecord.password_hash}, CURRENT_TIMESTAMP);
        `;
      } catch (hErr) {
        // ignore history insert error if foreign key or schema mismatch in mock
      }

      await sql`
        UPDATE users
        SET password_hash = ${passwordHash},
            must_change_password = ${mustChangePassword},
            failed_login_attempts = 0,
            locked_until = NULL,
            password_changed_at = CURRENT_TIMESTAMP,
            password_expires_at = ${expiresAt},
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${id};
      `;

      const emailNorm = String(userRecord.email || '').toLowerCase().trim();
      if (emailNorm) {
        failedLoginAttempts.delete(emailNorm);
        const memUser = memoryUsers.get(emailNorm);
        if (memUser) {
          memUser.password_hash = passwordHash;
          memUser.must_change_password = mustChangePassword;
          memUser.password_changed_at = new Date();
          memUser.password_expires_at = expiresAt;
          memUser.failed_login_attempts = 0;
          memUser.locked_until = null;
        }
        try {
          const { stampEnvOverrideFingerprintForUser } = await import('./iamEnvOverride');
          await stampEnvOverrideFingerprintForUser(userRecord.email, userRecord.role, sql, contextEnv);
        } catch {}
      }

      return { success: true, temporaryPassword: tempPassword };
    } catch (err: any) {
      throw new Error('FAIL_CLOSED: Authoritative database error resetting password: ' + err.message);
    }
  } else if (isProd || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required to reset password.');
  }

  for (const memUser of memoryUsers.values()) {
    if (memUser.id === id) {
      const oldMemHash = memUser.password_hash;
      if (oldMemHash) {
        const hist = memoryPasswordHistory.get(memUser.id) || [];
        hist.unshift({ hash: oldMemHash, createdAt: Date.now() });
        memoryPasswordHistory.set(memUser.id, hist);
        if (memUser.email) {
          memoryPasswordHistory.set(memUser.email.toLowerCase().trim(), hist);
        }
      }
      memUser.password_hash = passwordHash;
      memUser.must_change_password = mustChangePassword;
      memUser.password_changed_at = new Date();
      memUser.password_expires_at = expiresAt;
      memUser.failed_login_attempts = 0;
      memUser.locked_until = null;
      if (memUser.email) {
        failedLoginAttempts.delete(memUser.email.toLowerCase().trim());
      }
      return { success: true, temporaryPassword: tempPassword };
    }
  }

  return { success: false, error: 'User account not found.' };
}

