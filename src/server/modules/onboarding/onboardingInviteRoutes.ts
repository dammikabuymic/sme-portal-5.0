import { Hono } from 'hono';
import { adaptHandler, getNeonSql, isUseNeon, logSanitizedEvent } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { isProductionEnvironment } from '../../core/environment';
import { rateLimit } from '../../security/rateLimiter';
import { hashPassword, verifyPassword } from '../../services/iam/iamCrypto';
import { validatePasswordPolicy, getPasswordExpiryDays, checkPasswordHistory } from '../../services/iam/iamPolicy';
import {
  CANONICAL_SYSTEM_TENANT_ID,
  generateAuditLogId,
  generatePasswordHistoryId,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import { sha256Hex, shouldUseSecureCookie, timingSafeEqualStr } from './onboardingHelpers';

export function registerOnboardingInviteRoutes(router: Hono): void {
  // GET /api/v1/onboarding/invite/verify - Public verification of shareable vendor onboarding URL (?tenantId=...&invite=...)
  router.get('/onboarding/invite/verify', rateLimit({ limit: 30, windowSeconds: 60, keyPrefix: 'rl:onb-verify' }), adaptHandler(async (req, res) => {
    try {
      const rawTenantId = String(req.query?.tenantId || '').trim();
      const rawInvite = String(req.query?.invite || '').trim();
      if (!rawTenantId || !rawInvite) {
        return res.status(400).json({
          success: false,
          valid: false,
          code: 'MISSING_INVITATION_PARAMS',
          error: 'Both tenantId and invite token are required to verify vendor onboarding access.'
        });
      }

      const canonicalTenantId = resolveCanonicalTenantId(rawTenantId);
      if (!canonicalTenantId || canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID) {
        return res.status(400).json({
          success: false,
          valid: false,
          code: 'INVALID_TENANT_ID',
          error: 'Invalid vendor tenant identifier.'
        });
      }

      const sql = getNeonSql();
      if (!sql || !isUseNeon()) {
        return res.status(503).json({
          success: false,
          valid: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'Database connection unavailable to verify onboarding invitation.'
        });
      }

      const tenantRows = await sql`
        SELECT id, name, domain, plan_type, lifecycle_status, onboarding_status,
               onboarding_invitation_token, onboarding_invitation_expires_at
        FROM tenants
        WHERE id = ${canonicalTenantId} OR system_uid = ${canonicalTenantId}
        LIMIT 1;
      `;

      if (!tenantRows || tenantRows.length === 0) {
        return res.status(404).json({
          success: false,
          valid: false,
          code: 'TENANT_NOT_FOUND',
          error: 'Vendor store installation was not found.'
        });
      }

      const tenant = tenantRows[0];
      if (tenant.onboarding_status === 'COMPLETED') {
        return res.status(403).json({
          success: false,
          valid: false,
          code: 'ONBOARDING_ALREADY_COMPLETED',
          error: 'Store onboarding is already completed. Onboarding access is disabled for Merchant Administrators — please log in as Administrator to continue configuring your website.'
        });
      }

      const storedHash = String(tenant.onboarding_invitation_token || '');
      const candidateHash = await sha256Hex(rawInvite);
      if (!storedHash || !timingSafeEqualStr(storedHash, candidateHash)) {
        return res.status(403).json({
          success: false,
          valid: false,
          code: 'INVALID_OR_EXPIRED_INVITATION',
          error: 'Invalid or revoked onboarding invitation link. Contact your Super Administrator to issue a fresh onboarding URL.'
        });
      }

      const expiresAtMs = tenant.onboarding_invitation_expires_at
        ? new Date(tenant.onboarding_invitation_expires_at).getTime()
        : 0;
      if (!expiresAtMs || expiresAtMs <= Date.now()) {
        return res.status(403).json({
          success: false,
          valid: false,
          code: 'INVALID_OR_EXPIRED_INVITATION',
          error: 'This onboarding invitation link has expired. Contact your Super Administrator to generate a new onboarding URL.'
        });
      }

      const dbTenantId = String(tenant.id || canonicalTenantId);
      const adminRows = await sql`
        SELECT id, email, name, role, must_change_password, is_active
        FROM users
        WHERE tenant_id = ${dbTenantId} AND role = 'MerchantAdmin'
        ORDER BY created_at ASC
        LIMIT 1;
      `;

      const adminUser = adminRows?.[0];
      if (!adminUser || adminUser.is_active === false) {
        return res.status(403).json({
          success: false,
          valid: false,
          code: 'PREDEFINED_ADMIN_NOT_FOUND',
          error: 'No active predefined Merchant Administrator account is configured for this store. Contact your Super Administrator.'
        });
      }

      return res.status(200).json({
        success: true,
        valid: true,
        tenantId: dbTenantId,
        storeName: String(tenant.name || 'Vendor Store'),
        domain: tenant.domain || null,
        planType: String(tenant.plan_type || 'pro'),
        onboardingStatus: String(tenant.onboarding_status || 'PENDING_SETUP'),
        expiresAt: tenant.onboarding_invitation_expires_at,
        adminUser: {
          email: String(adminUser.email),
          name: String(adminUser.name || 'Store Administrator'),
          mustChangePassword: Boolean(adminUser.must_change_password)
        }
      });
    } catch (err: any) {
      console.error('[OnboardingRouter] Invite verify failed:', err.message);
      return res.status(500).json({
        success: false,
        valid: false,
        error: 'Failed to verify onboarding invitation.'
      });
    }
  }));

  // POST /api/v1/onboarding/invite/activate - Verify invite + predefined admin username, update admin password, and issue scoped onboarding session
  router.post('/onboarding/invite/activate', rateLimit({ limit: 15, windowSeconds: 60, keyPrefix: 'rl:onb-activate' }), adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId, invite: rawInvite, currentPassword, newPassword, confirmPassword } = req.body || {};
      if (!rawTenantId || !rawInvite) {
        return res.status(400).json({
          success: false,
          code: 'MISSING_INVITATION_PARAMS',
          error: 'Both tenantId and invite token are required.'
        });
      }

      const canonicalTenantId = resolveCanonicalTenantId(String(rawTenantId).trim());
      if (!canonicalTenantId || canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_TENANT_ID',
          error: 'Invalid vendor tenant identifier.'
        });
      }

      const sql = getNeonSql();
      if (!sql || !isUseNeon()) {
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'Database connection unavailable.'
        });
      }

      const tenantRows = await sql`
        SELECT id, name, onboarding_status, onboarding_invitation_token, onboarding_invitation_expires_at
        FROM tenants
        WHERE id = ${canonicalTenantId} OR system_uid = ${canonicalTenantId}
        LIMIT 1;
      `;

      if (!tenantRows || tenantRows.length === 0) {
        return res.status(404).json({
          success: false,
          code: 'TENANT_NOT_FOUND',
          error: 'Vendor store installation not found.'
        });
      }

      const tenant = tenantRows[0];
      if (tenant.onboarding_status === 'COMPLETED') {
        return res.status(403).json({
          success: false,
          code: 'ONBOARDING_ALREADY_COMPLETED',
          error: 'Store onboarding is already completed. Onboarding access is disabled for Merchant Administrators; please log in as Administrator to continue.'
        });
      }

      const storedHash = String(tenant.onboarding_invitation_token || '');
      const candidateHash = await sha256Hex(String(rawInvite).trim());
      if (!storedHash || !timingSafeEqualStr(storedHash, candidateHash)) {
        return res.status(403).json({
          success: false,
          code: 'INVALID_OR_EXPIRED_INVITATION',
          error: 'Invalid or revoked onboarding invitation token.'
        });
      }

      const expiresAtMs = tenant.onboarding_invitation_expires_at
        ? new Date(tenant.onboarding_invitation_expires_at).getTime()
        : 0;
      if (!expiresAtMs || expiresAtMs <= Date.now()) {
        return res.status(403).json({
          success: false,
          code: 'INVALID_OR_EXPIRED_INVITATION',
          error: 'This onboarding invitation link has expired.'
        });
      }

      const dbTenantId = String(tenant.id || canonicalTenantId);
      const adminRows = await sql`
        SELECT id, tenant_id, email, name, role, password_hash, must_change_password, is_active
        FROM users
        WHERE tenant_id = ${dbTenantId} AND role = 'MerchantAdmin'
        ORDER BY created_at ASC
        LIMIT 1;
      `;

      const adminUser = adminRows?.[0];
      if (!adminUser || adminUser.is_active === false) {
        return res.status(403).json({
          success: false,
          code: 'PREDEFINED_ADMIN_NOT_FOUND',
          error: 'Predefined Merchant Administrator account is unavailable or inactive.'
        });
      }

      const mustUpdatePassword = Boolean(adminUser.must_change_password);
      const suppliedCurrent = typeof currentPassword === 'string' && currentPassword.length > 0 ? currentPassword : '';
      const suppliedNew = typeof newPassword === 'string' && newPassword.length > 0 ? newPassword : '';
      const suppliedConfirm = typeof confirmPassword === 'string' ? confirmPassword : suppliedNew;

      if (!mustUpdatePassword) {
        if (!suppliedCurrent) {
          return res.status(401).json({
            success: false,
            code: 'PASSWORD_VERIFICATION_REQUIRED',
            error: 'Please enter your current administrator password to resume onboarding.'
          });
        }
        const currentOk = await verifyPassword(suppliedCurrent, adminUser.password_hash);
        if (!currentOk) {
          return res.status(401).json({
            success: false,
            code: 'INVALID_PASSWORD',
            error: 'Current administrator password is incorrect.'
          });
        }
      } else {
        if (!suppliedNew) {
          return res.status(400).json({
            success: false,
            code: 'NEW_PASSWORD_REQUIRED',
            error: 'Please set a new personal Administrator password before starting store setup.'
          });
        }
        if (suppliedCurrent) {
          const tempOk = await verifyPassword(suppliedCurrent, adminUser.password_hash);
          if (!tempOk) {
            return res.status(401).json({
              success: false,
              code: 'INVALID_PASSWORD',
              error: 'The temporary password entered does not match.'
            });
          }
        }
      }

      const reqEnv = req.requestSecrets || req.env;
      let passwordUpdated = false;
      if (suppliedNew) {
        if (suppliedNew !== suppliedConfirm) {
          return res.status(400).json({
            success: false,
            code: 'PASSWORD_MISMATCH',
            error: 'New password and confirmation do not match.'
          });
        }

        const policy = validatePasswordPolicy(suppliedNew, suppliedCurrent || undefined);
        if (!policy.valid) {
          return res.status(400).json({
            success: false,
            code: 'WEAK_PASSWORD',
            error: policy.error
          });
        }

        const isHistoryClean = await checkPasswordHistory(adminUser.id, suppliedNew, adminUser.password_hash);
        if (!isHistoryClean) {
          return res.status(400).json({
            success: false,
            code: 'PASSWORD_REUSED',
            error: 'New password must be different from your temporary/previous password.'
          });
        }

        const newHash = await hashPassword(suppliedNew);
        const expiryDays = await getPasswordExpiryDays();
        const effExpiryDays = expiryDays > 0 ? expiryDays : 90;
        const newExpiresAt = new Date(Date.now() + effExpiryDays * 86400 * 1000).toISOString();

        try {
          await sql`
            INSERT INTO password_history (id, user_id, password_hash, created_at)
            VALUES (${generatePasswordHistoryId()}, ${adminUser.id}, ${adminUser.password_hash}, CURRENT_TIMESTAMP);
          `;
        } catch {}

        await sql`
          UPDATE users
          SET password_hash = ${newHash},
              must_change_password = FALSE,
              password_changed_at = CURRENT_TIMESTAMP,
              password_expires_at = ${newExpiresAt},
              failed_login_attempts = 0,
              locked_until = NULL,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${adminUser.id};
        `;
        passwordUpdated = true;

        try {
          const { stampEnvOverrideFingerprintForUser } = await import('../../services/iam/iamEnvOverride');
          await stampEnvOverrideFingerprintForUser(adminUser.email, 'MerchantAdmin', sql, reqEnv);
        } catch (stampErr: any) {
          console.warn('[Onboarding] Error stamping env override fingerprint:', stampErr?.message);
        }

        try {
          await sql`
            INSERT INTO audit_logs (id, user_id, username, action, details, user_email, user_role, entity_type, entity_id, tenant_id, created_at)
            VALUES (
              ${generateAuditLogId()},
              ${adminUser.id},
              ${String(adminUser.name || adminUser.email)},
              'VENDOR_ONBOARDING_PASSWORD_UPDATED',
              ${JSON.stringify({ tenantId: dbTenantId, method: 'onboarding_invite_link' })},
              ${adminUser.email},
              'MerchantAdmin',
              'user',
              ${adminUser.id},
              ${dbTenantId},
              CURRENT_TIMESTAMP
            );
          `;
        } catch {}
      }

      const isProd = isProductionEnvironment(reqEnv);
      const tokenPayload = {
        id: String(adminUser.id),
        email: String(adminUser.email),
        name: String(adminUser.name || 'Store Administrator'),
        role: 'MerchantAdmin' as const,
        tenantId: dbTenantId,
        mustChangePassword: false
      };

      const token = await EdgeAuthService.generateToken(tokenPayload, reqEnv);
      EdgeAuthService.recordTokenActivity(token);
      const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
      res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);

      logSanitizedEvent('info', 'onboarding_invite_activated', `Vendor MerchantAdmin activated onboarding for ${dbTenantId}`, {
        tenantId: dbTenantId,
        userId: adminUser.id,
        passwordUpdated
      });

      return res.status(200).json({
        success: true,
        tenantId: dbTenantId,
        passwordUpdated,
        token,
        user: tokenPayload
      });
    } catch (err: any) {
      console.error('[OnboardingRouter] Invite activate failed:', err.message);
      return res.status(500).json({
        success: false,
        error: 'Failed to activate onboarding session: ' + err.message
      });
    }
  }));
}
