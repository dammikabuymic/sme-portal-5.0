import { getNeonSql, isUseNeon, logSanitizedEvent } from '../../kernel';
import { BACK_OFFICE_AUTH_ROLES } from '../../../services/authService';
import { memoryUsers } from './iamMemoryStore';
import { isProductionEnvironment } from '../../core/environment';
import { generateTokenId } from '../../../utils/idGenerator';
import { completePasswordReset } from './iamForgotComplete';

import {
  type ForgotPasswordRecord,
  forgotPasswordRequests,
  rateLimitTracker,
  checkRateLimit,
  recordRateLimitAttempt,
  verifySuperAdminMasterSecret
} from './iamForgotStore';

export {
  type ForgotPasswordRecord,
  forgotPasswordRequests,
  rateLimitTracker,
  checkRateLimit,
  recordRateLimitAttempt,
  verifySuperAdminMasterSecret,
  completePasswordReset
};

/**
 * Dispatches a password reset verification code with anti-enumeration and rate limiting protections.
 */
export async function requestPasswordResetCode(
  rawEmail: string,
  portalType: 'customer' | 'admin' | 'superadmin' = 'customer',
  clientIp: string = '127.0.0.1',
  contextEnv?: any
): Promise<{ success: boolean; message?: string; cooldown?: number; devCode?: string; error?: string }> {
  if (!rawEmail || !rawEmail.includes('@')) {
    return { success: false, error: 'A valid email address is required.' };
  }

  const email = rawEmail.toLowerCase().trim();
  const rateLimitKey = `${clientIp}:${email}`;

  // 1. Rate Limit & Cooldown Check
  const rateLimit = checkRateLimit(rateLimitKey);
  if (!rateLimit.allowed) {
    return { success: false, error: rateLimit.error };
  }
  recordRateLimitAttempt(rateLimitKey);

  // 2. Authoritative User Lookup
  const sql = getNeonSql();
  let userRecord: any = null;
  const isProd = isProductionEnvironment(contextEnv);

  if (sql && isUseNeon()) {
    try {
      const rows = await sql`
        SELECT id, tenant_id, email, name, role, is_active, password_hash
        FROM users
        WHERE LOWER(TRIM(email)) = ${email}
        LIMIT 1;
      `;
      if (rows && rows.length > 0) {
        userRecord = rows[0];
      }
    } catch (err: any) {
      if (isProd) {
        throw new Error('FAIL_CLOSED: Authoritative database lookup error during password reset request: ' + err.message);
      }
      console.warn('[IAMForgotOps] Database lookup error:', err.message);
    }
  } else if (isProd || isUseNeon()) {
    throw new Error('FAIL_CLOSED: Authoritative database connection required for password reset.');
  }

  if (!userRecord && !isProd && !isUseNeon()) {
    userRecord = memoryUsers.get(email);
  }

  // 3. Anti-Enumeration Protection:
  // If account does not exist or is inactive, return uniform safe message
  if (!userRecord || !userRecord.is_active) {
    return {
      success: true,
      message: 'If an active account is registered with this email, a 6-digit security code has been dispatched.',
      cooldown: 60
    };
  }

  // 4. Role-Based Scope Restriction
  const role = userRecord.role;
  if (portalType === 'customer' && role !== 'Customer') {
    return {
      success: true,
      message: 'If an active account is registered with this email, a 6-digit security code has been dispatched.',
      cooldown: 60
    };
  }
  if (portalType === 'admin' && !BACK_OFFICE_AUTH_ROLES.has(role)) {
    return {
      success: true,
      message: 'If an active account is registered with this email, a 6-digit security code has been dispatched.',
      cooldown: 60
    };
  }
  if (portalType === 'superadmin' && role !== 'SuperAdmin') {
    return {
      success: true,
      message: 'If an active account is registered with this email, a 6-digit security code has been dispatched.',
      cooldown: 60
    };
  }

  // 5. Generate high-entropy 6-digit verification code via Web Crypto CSPRNG
  const randBuf = new Uint32Array(1);
  crypto.getRandomValues(randBuf);
  const code = String(100000 + (randBuf[0] % 900000));
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry

  forgotPasswordRequests.set(email, {
    email,
    userId: userRecord.id,
    role,
    code,
    expiresAt,
    attempts: 0,
    lastRequestedAt: Date.now()
  });

  logSanitizedEvent('info', 'password_reset_code_requested', `Password reset code requested for ${role} account`, {
    role,
    portalType
  });

  // Dispatch password reset email via Resend API
  try {
    const { EmailService } = await import('../emailService');
    const sendResult = await EmailService.sendPasswordResetEmail({
      to: email,
      recipientName: userRecord.name,
      code,
      portalType,
      contextEnv
    });

    if (sendResult.sent) {
      logSanitizedEvent('info', 'password_reset_email_dispatched', `Password reset code dispatched via Resend to ${role} (${email})`, {
        messageId: sendResult.messageId,
        portalType
      });
    } else if (sendResult.unconfigured) {
      logSanitizedEvent('info', 'password_reset_email_unconfigured', 'Resend API key not configured; delivery skipped with safe fallback');
    } else {
      logSanitizedEvent('warn', 'password_reset_email_failed', `Resend delivery failed for ${email}: ${sendResult.error}`);
    }
  } catch (emailErr: any) {
    console.warn('[IAMForgotOps] Resend email dispatch error:', emailErr?.message);
  }

  if (!isProd) {
    console.log(`[IAM Security] Reset code generated for ${role} (${email}) (Expires in 10m)`);
  }

  return {
    success: true,
    message: 'A 6-digit verification code has been dispatched to your email address.',
    cooldown: 60,
    devCode: isProd ? undefined : code
  };
}

/**
 * Validates the verification code (and Master Recovery Secret for SuperAdmin).
 * Issues a single-use high-entropy reset token.
 */
export async function verifyPasswordResetCode(
  rawEmail: string,
  code: string,
  portalType: 'customer' | 'admin' | 'superadmin' = 'customer',
  masterSecret?: string,
  contextEnv?: any
): Promise<{ success: boolean; verified?: boolean; resetToken?: string; error?: string }> {
  if (!rawEmail || !code) {
    return { success: false, error: 'Email and verification code are required.' };
  }

  const email = rawEmail.toLowerCase().trim();
  const record = forgotPasswordRequests.get(email);

  if (!record) {
    return { success: false, error: 'No active password reset request found. Please request a new code.' };
  }

  if (Date.now() > record.expiresAt) {
    forgotPasswordRequests.delete(email);
    return { success: false, error: 'Verification code has expired. Please request a new code.' };
  }

  record.attempts += 1;
  if (record.attempts > 3) {
    forgotPasswordRequests.delete(email);
    return { success: false, error: 'Maximum verification attempts exceeded. For security, please request a new code.' };
  }

  if (record.code !== code.trim()) {
    const remaining = 3 - record.attempts;
    return { success: false, error: `Invalid verification code. ${remaining} attempt(s) remaining.` };
  }

  // SuperAdmin Restriction: Validate Master System Recovery Key
  if (record.role === 'SuperAdmin' || portalType === 'superadmin') {
    if (!verifySuperAdminMasterSecret(masterSecret, contextEnv)) {
      return { 
        success: false, 
        error: 'Security Restriction: Super Admin reset requires a valid Platform Master Recovery Secret.' 
      };
    }
  }

  // Generate single-use reset token
  const resetToken = generateTokenId();
  record.resetToken = resetToken;

  return {
    success: true,
    verified: true,
    resetToken
  };
}


