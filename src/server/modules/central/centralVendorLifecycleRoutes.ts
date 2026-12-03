import { Hono } from 'hono';
import { isUseNeon, getNeonSql, getDbPool } from '../../kernel';
import { COMMERCIAL_PLANS, validateAndResolvePlan } from '../../core/environment';
import { CANONICAL_SYSTEM_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { VendorLifecycleStatus } from '../../services/tenantProvisioningService';
import {
  clearTenantEntitlementCache,
  invalidateTenantOnboardingCache
} from '../../middleware/tenantGuard';
import { withDatabaseTransaction } from '../../database/transaction';
import { recordTransactionalAuditLog } from '../../database/repositories/auditLogRepository';
import { UpgradeRequestRepository } from '../../database/repositories/upgradeRequestRepository';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import {
  normalizeAdminViewMode,
  resolveAdminWorkspaceState,
  getDefaultAdminViewModeForPlan,
  getPackageCeilingViewMode
} from '../../../utils/adminViewMode';

const VALID_VENDOR_LIFECYCLE_STATUSES: ReadonlySet<VendorLifecycleStatus> = new Set([
  'PROVISIONED',
  'ONBOARDING',
  'ACTIVE',
  'SUSPENDED',
  'ARCHIVED'
]);

export function registerCentralVendorLifecycleRoutes(router: Hono): void {
  // PATCH /api/v1/central/vendors/:tenantId/lifecycle - Update commercial plan or vendor lifecycle without altering onboarding_status
  router.patch('/central/vendors/:tenantId/lifecycle', async (c) => {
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
          error: 'Platform host tenant lifecycle cannot be altered via vendor endpoints.'
        }, 400);
      }

      const body = await c.req.json().catch(() => ({}));
      const nextLifecycle = body.lifecycleStatus ? String(body.lifecycleStatus).trim().toUpperCase() as VendorLifecycleStatus : undefined;
      if (nextLifecycle && !VALID_VENDOR_LIFECYCLE_STATUSES.has(nextLifecycle)) {
        return c.json({
          success: false,
          code: 'INVALID_LIFECYCLE_STATUS',
          error: `Invalid lifecycleStatus '${nextLifecycle}'. Allowed: PROVISIONED, ONBOARDING, ACTIVE, SUSPENDED, ARCHIVED.`
        }, 400);
      }

      const hasPlanUpdate = body.planType !== undefined && String(body.planType).trim() !== '';
      const resolvedPlan = hasPlanUpdate ? validateAndResolvePlan(String(body.planType)).plan : undefined;
      const planDef = resolvedPlan ? COMMERCIAL_PLANS[resolvedPlan] : undefined;

      const downgradeExpiredTrial = body.downgradeExpiredTrial === true;
      const requestedAdminViewMode = downgradeExpiredTrial
        ? 'basic'
        : (body.adminViewMode !== undefined ? normalizeAdminViewMode(body.adminViewMode) : undefined);
      if (body.adminViewMode !== undefined && !requestedAdminViewMode) {
        return c.json({
          success: false,
          code: 'INVALID_VIEW_MODE',
          error: "Invalid adminViewMode. Allowed: 'basic', 'moderate', 'complete'."
        }, 400);
      }

      const requestedMaxViewMode = downgradeExpiredTrial
        ? 'basic'
        : (body.maxAdminViewMode !== undefined ? normalizeAdminViewMode(body.maxAdminViewMode) : undefined);
      if (body.maxAdminViewMode !== undefined && !requestedMaxViewMode) {
        return c.json({
          success: false,
          code: 'INVALID_MAX_VIEW_MODE',
          error: "Invalid maxAdminViewMode. Allowed: 'basic', 'moderate', 'complete'."
        }, 400);
      }

      const hasLockUpdate = downgradeExpiredTrial || body.adminViewLocked !== undefined;
      const nextLockFlag = downgradeExpiredTrial ? true : (body.adminViewLocked !== undefined ? Boolean(body.adminViewLocked) : undefined);

      const hasCommitmentUpdate = downgradeExpiredTrial || body.commitmentExtended !== undefined;
      const nextCommitmentFlag = downgradeExpiredTrial ? false : (body.commitmentExtended !== undefined ? Boolean(body.commitmentExtended) : undefined);

      const hasTrialExtension = Number.isFinite(Number(body.extendTrialDays)) && Number(body.extendTrialDays) > 0;
      const explicitTrialEndsAt = body.trialEndsAt ? new Date(body.trialEndsAt) : null;
      const hasWorkspacePatch = Boolean(
        requestedAdminViewMode || requestedMaxViewMode || hasLockUpdate || hasCommitmentUpdate || downgradeExpiredTrial
      );

      const updated = await withDatabaseTransaction(async (tx) => {
        const lockRes = await tx.query(
          `SELECT id, plan_type, lifecycle_status, onboarding_status, config_version,
                  max_couriers, max_products, allowed_couriers, allowed_payment_methods,
                  features, trial_ends_at
           FROM tenants
           WHERE id = $1 OR system_uid = $1
           FOR UPDATE`,
          [canonicalTenantId]
        );
        const row = lockRes.rows?.[0];
        if (!row) return null;

        const dbTenantId = String(row.id);
        const appliedLifecycle = nextLifecycle || String(row.lifecycle_status || 'PROVISIONED');
        const nextVersion = Number(row.config_version || 1) + 1;
        const effectivePlan = resolvedPlan || (validateAndResolvePlan(row.plan_type).plan);
        const effectivePlanDef = COMMERCIAL_PLANS[effectivePlan] || COMMERCIAL_PLANS.free_trial;

        const currentFeatures = typeof row.features === 'string'
          ? (() => { try { return JSON.parse(row.features); } catch { return {}; } })()
          : (row.features && typeof row.features === 'object' ? row.features : {});

        const baseFeatures = (resolvedPlan && planDef)
          ? { ...currentFeatures, ...planDef.features, maxBanners: planDef.quotas.maxBanners }
          : { ...currentFeatures };

        if (requestedAdminViewMode) baseFeatures.adminViewMode = requestedAdminViewMode;
        else if (resolvedPlan && !baseFeatures.adminViewMode) baseFeatures.adminViewMode = getDefaultAdminViewModeForPlan(effectivePlan);

        if (requestedMaxViewMode) baseFeatures.maxAdminViewMode = requestedMaxViewMode;
        else if (resolvedPlan) baseFeatures.maxAdminViewMode = getPackageCeilingViewMode(effectivePlan);

        if (nextLockFlag !== undefined) baseFeatures.adminViewLocked = nextLockFlag;
        else if (resolvedPlan && resolvedPlan !== 'free_trial') baseFeatures.adminViewLocked = false;

        if (nextCommitmentFlag !== undefined) baseFeatures.commitmentExtended = nextCommitmentFlag;
        else if (resolvedPlan && resolvedPlan !== 'free_trial') baseFeatures.commitmentExtended = true;

        let nextTrialEndsAt = row.trial_ends_at ? new Date(row.trial_ends_at) : null;
        if (explicitTrialEndsAt && !Number.isNaN(explicitTrialEndsAt.getTime())) {
          nextTrialEndsAt = explicitTrialEndsAt;
        } else if (hasTrialExtension) {
          const baseMs = Math.max(Date.now(), nextTrialEndsAt ? nextTrialEndsAt.getTime() : Date.now());
          nextTrialEndsAt = new Date(baseMs + Number(body.extendTrialDays) * 86400 * 1000);
        }

        if ((resolvedPlan && planDef) || hasWorkspacePatch) {
          const nextCouriersMax = (resolvedPlan && planDef) ? planDef.quotas.maxCouriers : (row.max_couriers ?? effectivePlanDef.quotas.maxCouriers);
          const nextProductsMax = (resolvedPlan && planDef) ? planDef.quotas.maxProducts : (row.max_products ?? effectivePlanDef.quotas.maxProducts);
          const nextAllowedCouriers = (resolvedPlan && planDef)
            ? planDef.quotas.allowedCouriers
            : (Array.isArray(row.allowed_couriers) ? row.allowed_couriers : effectivePlanDef.quotas.allowedCouriers);
          const nextAllowedPayments = (resolvedPlan && planDef)
            ? planDef.quotas.allowedPaymentMethods
            : (Array.isArray(row.allowed_payment_methods) ? row.allowed_payment_methods : effectivePlanDef.quotas.allowedPaymentMethods);

          await tx.query(
            `UPDATE tenants
             SET lifecycle_status = $2,
                 plan_type = $3,
                 max_couriers = $4,
                 max_products = $5,
                 allowed_couriers = $6::jsonb,
                 allowed_payment_methods = $7::jsonb,
                 features = $8::jsonb,
                 config_version = $9,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [
              dbTenantId,
              appliedLifecycle,
              effectivePlan,
              nextCouriersMax,
              nextProductsMax,
              JSON.stringify(nextAllowedCouriers),
              JSON.stringify(nextAllowedPayments),
              JSON.stringify(baseFeatures),
              nextVersion
            ]
          );
        } else {
          await tx.query(
            `UPDATE tenants
             SET lifecycle_status = $2,
                 config_version = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [dbTenantId, appliedLifecycle, nextVersion]
          );
        }

        if (nextTrialEndsAt && (hasTrialExtension || explicitTrialEndsAt)) {
          await tx.query(
            `UPDATE tenants
             SET trial_ends_at = $2::timestamptz,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [dbTenantId, nextTrialEndsAt.toISOString()]
          );
        }

        const resolvedWs = resolveAdminWorkspaceState({
          tenant: {
            planType: effectivePlan,
            trialEndsAt: nextTrialEndsAt ? nextTrialEndsAt.toISOString() : null,
            features: baseFeatures
          }
        });

        await recordTransactionalAuditLog(tx, {
          actorId: authUser?.id ? String(authUser.id) : undefined,
          actorEmail: authUser?.email ? String(authUser.email) : undefined,
          actorRole: authUser?.role ? String(authUser.role) : 'SuperAdmin',
          action: downgradeExpiredTrial ? 'EXPIRED_TRIAL_DOWNGRADED_TO_BASIC' : 'CENTRAL_VENDOR_LIFECYCLE_UPDATED',
          entityType: 'tenant',
          entityId: dbTenantId,
          tenantId: dbTenantId,
          details: {
            previousLifecycleStatus: row.lifecycle_status || null,
            lifecycleStatus: appliedLifecycle,
            previousPlanType: row.plan_type,
            planType: effectivePlan,
            adminViewMode: resolvedWs.activeMode,
            maxAdminViewMode: resolvedWs.maxAllowedMode,
            adminViewLocked: resolvedWs.isLockedBySuperAdmin,
            commitmentExtended: resolvedWs.commitmentExtended,
            trialEndsAt: resolvedWs.trialEndsAt,
            onboardingStatusPreserved: row.onboarding_status,
            configVersion: nextVersion
          }
        });

        return {
          tenantId: dbTenantId,
          lifecycleStatus: appliedLifecycle,
          planType: effectivePlan,
          onboardingStatus: String(row.onboarding_status),
          configVersion: nextVersion,
          adminViewMode: resolvedWs.activeMode,
          maxAdminViewMode: resolvedWs.maxAllowedMode,
          adminViewLocked: resolvedWs.isLockedBySuperAdmin,
          commitmentExtended: resolvedWs.commitmentExtended,
          trialEndsAt: resolvedWs.trialEndsAt,
          isTrialExpired: resolvedWs.isTrialExpired
        };
      }, { secrets: reqSecrets });

      if (!updated) {
        return c.json({
          success: false,
          code: 'TENANT_NOT_FOUND',
          error: `Vendor tenant '${canonicalTenantId}' not found.`
        }, 404);
      }

      invalidateTenantOnboardingCache(updated.tenantId);
      clearTenantEntitlementCache(updated.tenantId);

      if (resolvedPlan && planDef) {
        await UpgradeRequestRepository.applyTenantEntitlements({
          tenantId: updated.tenantId,
          planType: resolvedPlan,
          actorId: authUser?.id ? String(authUser.id) : undefined,
          actorEmail: authUser?.email ? String(authUser.email) : undefined,
          actorRole: 'SuperAdmin',
          reason: `Vendor lifecycle updated to plan ${resolvedPlan}`,
          secrets: reqSecrets
        }).catch(() => {});
      }

      if (hasWorkspacePatch || hasTrialExtension || explicitTrialEndsAt) {
        const existingCfg = await ConfigurationRepository.getConfig(updated.tenantId).catch(() => ({}));
        await ConfigurationRepository.updateConfig({
          adminViewMode: updated.adminViewMode,
          adminWorkspacePolicy: {
            ...(existingCfg?.adminWorkspacePolicy || {}),
            packagePlan: updated.planType as any,
            maxAllowedViewMode: updated.maxAdminViewMode,
            lockedBySuperAdmin: updated.adminViewLocked,
            lockedMode: updated.adminViewLocked ? updated.adminViewMode : undefined,
            commitmentExtended: updated.commitmentExtended,
            trialEndsAt: updated.trialEndsAt || undefined,
            updatedBy: authUser?.email || 'SuperAdmin',
            updatedAt: new Date().toISOString()
          }
        }, updated.tenantId, {
          bypassOnboardingForSystemOp: true,
          actorId: authUser?.id ? String(authUser.id) : 'SYSTEM',
          actorEmail: authUser?.email ? String(authUser.email) : undefined,
          actorRole: 'SuperAdmin',
          reason: downgradeExpiredTrial
            ? 'SuperAdmin enforced Basic mode after free trial expired without commitment extension'
            : 'SuperAdmin updated tenant workspace view configuration',
          operationMode: 'SYSTEM_UPDATE',
          secrets: reqSecrets
        }).catch(() => {});
      }

      return c.json({
        success: true,
        vendor: updated
      }, 200);
    } catch (err: any) {
      const status = err?.code === 'TRANSACTION_UNAVAILABLE' || err?.code === 'DATABASE_UNAVAILABLE' ? 503 : 500;
      return c.json({
        success: false,
        code: err?.code || 'LIFECYCLE_UPDATE_FAILED',
        error: err.message || 'Failed to update vendor lifecycle.'
      }, status);
    }
  });
}
