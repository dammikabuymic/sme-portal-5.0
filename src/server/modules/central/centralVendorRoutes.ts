import { Hono } from 'hono';
import { isUseNeon, getNeonSql, getDbPool } from '../../kernel';
import {
  CANONICAL_SYSTEM_TENANT_ID,
  generateRawUuid,
  resolveCanonicalTenantId
} from '../../../utils/idGenerator';
import { provisionNewVendorInstallation } from '../../services/tenantProvisioningService';
import { withDatabaseTransaction } from '../../database/transaction';
import { recordTransactionalAuditLog } from '../../database/repositories/auditLogRepository';
import { resolveAdminWorkspaceState } from '../../../utils/adminViewMode';

async function hashInvitationToken(raw: string): Promise<string> {
  const bytes = new TextEncoder().encode(raw);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function registerCentralVendorRoutes(router: Hono): void {
  // GET /api/v1/central/vendors - Authoritative vendor tenant directory with lifecycle, plan, and onboarding status
  router.get('/central/vendors', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const neonSql = getNeonSql();
      if (!isUseNeon() || !neonSql) {
        return c.json({
          success: false,
          code: 'DATABASE_UNAVAILABLE',
          error: 'Authoritative PostgreSQL database is unavailable to list vendor tenants.'
        }, 503);
      }

      const rows = await neonSql`
        SELECT t.id, t.system_uid, t.name, t.domain, t.plan_type, t.status, t.lifecycle_status,
               t.onboarding_status, t.onboarding_completed_at, t.setup_template_version,
               t.config_version, t.provisioned_by, t.onboarding_invitation_token,
               t.onboarding_invitation_expires_at, t.trial_ends_at, t.features,
               t.created_at, t.updated_at,
               (
                 SELECT u.email
                 FROM users u
                 WHERE u.tenant_id = t.id AND u.role = 'MerchantAdmin'
                 ORDER BY u.created_at ASC
                 LIMIT 1
               ) AS admin_email
        FROM tenants t
        WHERE t.id != ${CANONICAL_SYSTEM_TENANT_ID}
        ORDER BY t.created_at ASC, t.id ASC;
      `;

      const nowMs = Date.now();
      const vendors = (rows || []).map((r: any) => {
        const invExpiry = r.onboarding_invitation_expires_at ? new Date(r.onboarding_invitation_expires_at).getTime() : 0;
        const invitationActive = Boolean(r.onboarding_invitation_token && invExpiry > nowMs);
        const rawFeatures = typeof r.features === 'string'
          ? (() => { try { return JSON.parse(r.features); } catch { return {}; } })()
          : (r.features && typeof r.features === 'object' ? r.features : {});
        const resolvedWs = resolveAdminWorkspaceState({
          tenant: {
            planType: r.plan_type || 'free_trial',
            trialEndsAt: r.trial_ends_at || null,
            features: rawFeatures
          },
          nowMs
        });
        return {
          id: String(r.id),
          systemUid: String(r.system_uid || r.id),
          name: String(r.name || 'Vendor Store'),
          domain: r.domain || null,
          planType: String(r.plan_type || 'free_trial'),
          status: String(r.status || 'active'),
          lifecycleStatus: String(
            r.lifecycle_status || (r.onboarding_status === 'COMPLETED' ? 'ACTIVE' : 'PROVISIONED')
          ),
          onboardingStatus: String(r.onboarding_status || 'PENDING_SETUP'),
          onboardingCompletedAt: r.onboarding_completed_at || null,
          setupTemplateVersion: r.setup_template_version || null,
          configVersion: Number(r.config_version || 1),
          provisionedBy: r.provisioned_by || null,
          invitationActive,
          invitationExpiresAt: r.onboarding_invitation_expires_at || null,
          trialEndsAt: resolvedWs.trialEndsAt,
          trialDaysRemaining: resolvedWs.trialDaysRemaining,
          isTrialExpired: resolvedWs.isTrialExpired,
          commitmentExtended: resolvedWs.commitmentExtended,
          adminViewMode: resolvedWs.activeMode,
          maxAdminViewMode: resolvedWs.maxAllowedMode,
          adminViewLocked: resolvedWs.isLockedBySuperAdmin,
          adminEmail: r.admin_email || null,
          createdAt: r.created_at || null,
          updatedAt: r.updated_at || null
        };
      });

      return c.json({
        success: true,
        vendors
      }, 200);
    } catch (err: any) {
      return c.json({
        success: false,
        code: 'DATABASE_UNAVAILABLE',
        error: 'Failed to retrieve central vendor directory: ' + err.message
      }, 503);
    }
  });

  // POST /api/v1/central/vendors/provision - Provision a new vendor tenant & MerchantAdmin atomically via existing provisioner
  router.post('/central/vendors/provision', async (c) => {
    try {
      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      const neonSql = getNeonSql();
      const pool = getDbPool();
      if (!isUseNeon() || (!neonSql && !pool && !reqSecrets?.NEON_DATABASE_URL && !reqSecrets?.DATABASE_URL)) {
        return c.json({
          success: false,
          code: 'DATABASE_UNAVAILABLE',
          error: 'Authoritative PostgreSQL database connection is unavailable for vendor provisioning.'
        }, 503);
      }

      const authUser = (c as any).get('user');
      const body = await c.req.json().catch(() => ({}));
      const requestedTenantId = body.tenantId ? String(body.tenantId).trim() : undefined;

      const result = await provisionNewVendorInstallation({
        tenantId: requestedTenantId,
        generateUniqueId: !requestedTenantId,
        storeName: body.storeName ? String(body.storeName).trim() : undefined,
        planType: body.planType ? String(body.planType).trim() : undefined,
        domain: body.domain ? String(body.domain).trim() : undefined,
        lifecycleStatus: body.lifecycleStatus,
        issueInvitation: body.issueInvitation !== false,
        invitationTtlDays: body.invitationTtlDays ? Number(body.invitationTtlDays) : 7,
        merchantAdmin: body.merchantAdmin
          ? {
              email: String(body.merchantAdmin.email || ''),
              name: body.merchantAdmin.name ? String(body.merchantAdmin.name) : undefined,
              initialPassword: body.merchantAdmin.initialPassword ? String(body.merchantAdmin.initialPassword) : undefined,
              mustChangePassword: body.merchantAdmin.mustChangePassword !== false
            }
          : undefined,
        actorId: authUser?.id ? String(authUser.id) : undefined,
        actorEmail: authUser?.email ? String(authUser.email) : undefined,
        actorRole: authUser?.role ? String(authUser.role) : undefined,
        secrets: reqSecrets
      });

      if (!result.success) {
        const status =
          result.code === 'DATABASE_UNAVAILABLE' || result.code === 'TRANSACTION_UNAVAILABLE' ? 503 :
          result.code === 'TENANT_ALREADY_EXISTS' || result.code === 'ADMIN_EMAIL_ALREADY_EXISTS' ? 409 :
          400;
        return c.json(result, status);
      }

      return c.json({
        success: true,
        message: `Vendor tenant '${result.tenantId}' provisioned cleanly with PENDING_SETUP onboarding status.`,
        vendor: result
      }, 201);
    } catch (err: any) {
      const status = err?.code === 'TRANSACTION_UNAVAILABLE' || err?.code === 'DATABASE_UNAVAILABLE' ? 503 : 500;
      return c.json({
        success: false,
        code: err?.code || 'PROVISIONING_FAILED',
        error: err.message || 'Vendor provisioning failed.'
      }, status);
    }
  });

  // POST /api/v1/central/vendors/:tenantId/invitation - Issue or rotate initial onboarding invitation without resetting onboarding_status
  router.post('/central/vendors/:tenantId/invitation', async (c) => {
    try {
      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      const neonSql = getNeonSql();
      const pool = getDbPool();
      if (!isUseNeon() || (!neonSql && !pool && !reqSecrets?.NEON_DATABASE_URL && !reqSecrets?.DATABASE_URL)) {
        return c.json({
          success: false,
          code: 'DATABASE_UNAVAILABLE',
          error: 'Authoritative PostgreSQL database connection is unavailable.'
        }, 503);
      }

      const authUser = (c as any).get('user');
      const rawParam = c.req.param('tenantId') || '';
      const canonicalTenantId = resolveCanonicalTenantId(rawParam);
      if (!canonicalTenantId || canonicalTenantId === CANONICAL_SYSTEM_TENANT_ID) {
        return c.json({
          success: false,
          code: 'RESERVED_SYSTEM_TENANT',
          error: 'A valid vendor tenant ID is required for onboarding invitations.'
        }, 400);
      }

      const body = await c.req.json().catch(() => ({}));
      const ttlDays = Math.max(1, Math.min(30, Number(body.ttlDays || body.invitationTtlDays) || 7));
      const rawToken = `INV-${generateRawUuid().replace(/-/g, '')}`;
      const tokenHash = await hashInvitationToken(rawToken);
      const expiresAt = new Date(Date.now() + ttlDays * 86400 * 1000).toISOString();

      const updated = await withDatabaseTransaction(async (tx) => {
        const lockRes = await tx.query(
          `SELECT id, onboarding_status, lifecycle_status
           FROM tenants
           WHERE id = $1 OR system_uid = $1
           FOR UPDATE`,
          [canonicalTenantId]
        );
        const row = lockRes.rows?.[0];
        if (!row) {
          return null;
        }
        const dbTenantId = String(row.id);
        const nextLifecycle = row.onboarding_status === 'COMPLETED'
          ? (row.lifecycle_status || 'ACTIVE')
          : 'ONBOARDING';

        await tx.query(
          `UPDATE tenants
           SET onboarding_invitation_token = $2,
               onboarding_invitation_expires_at = $3::timestamptz,
               lifecycle_status = $4,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [dbTenantId, tokenHash, expiresAt, nextLifecycle]
        );

        await recordTransactionalAuditLog(tx, {
          actorId: authUser?.id ? String(authUser.id) : undefined,
          actorEmail: authUser?.email ? String(authUser.email) : undefined,
          actorRole: authUser?.role ? String(authUser.role) : 'SuperAdmin',
          action: 'VENDOR_ONBOARDING_INVITATION_ISSUED',
          entityType: 'tenant',
          entityId: dbTenantId,
          tenantId: dbTenantId,
          details: {
            expiresAt,
            lifecycleStatus: nextLifecycle,
            onboardingStatusPreserved: row.onboarding_status
          }
        });

        return {
          tenantId: dbTenantId,
          onboardingStatus: String(row.onboarding_status),
          lifecycleStatus: nextLifecycle
        };
      }, { secrets: reqSecrets });

      if (!updated) {
        return c.json({
          success: false,
          code: 'TENANT_NOT_FOUND',
          error: `Vendor tenant '${canonicalTenantId}' not found.`
        }, 404);
      }

      return c.json({
        success: true,
        tenantId: updated.tenantId,
        onboardingStatus: updated.onboardingStatus,
        lifecycleStatus: updated.lifecycleStatus,
        invitation: {
          token: rawToken,
          expiresAt,
          onboardingPath: `/onboarding?tenantId=${encodeURIComponent(updated.tenantId)}&invite=${encodeURIComponent(rawToken)}`
        }
      }, 200);
    } catch (err: any) {
      const status = err?.code === 'TRANSACTION_UNAVAILABLE' || err?.code === 'DATABASE_UNAVAILABLE' ? 503 : 500;
      return c.json({
        success: false,
        code: err?.code || 'INVITATION_ISSUE_FAILED',
        error: err.message || 'Failed to issue onboarding invitation.'
      }, status);
    }
  });
}
