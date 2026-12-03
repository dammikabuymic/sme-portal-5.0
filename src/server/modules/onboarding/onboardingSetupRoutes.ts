import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { CANONICAL_SYSTEM_TENANT_ID } from '../../../utils/idGenerator';
import { InitialStoreSetupService } from '../../services/initialStoreSetupService';
import {
  isOnboardingOperatorRole,
  resolveOnboardingTarget,
  validateDraftStructure
} from './onboardingHelpers';

export function registerOnboardingSetupRoutes(router: Hono): void {
  // POST /api/v1/onboarding/setup - Execute one-time initial store setup from saved draft
  router.post('/onboarding/setup', EdgeAuthService.middleware('MerchantAdmin'), async (c) => {
    try {
      const user = (c as any).get('user');
      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      if (!user || !isOnboardingOperatorRole(user.role)) {
        return c.json({ success: false, error: 'Forbidden: Initial store setup requires MerchantAdmin or SuperAdmin role.' }, 403);
      }

      const body = await c.req.json().catch(() => ({}));
      let target: { tenantId: string; isSuperAdmin: boolean };
      try {
        const fakeReq = {
          header: (name: string) => c.req.header(name),
          query: c.req.query(),
          body
        };
        target = resolveOnboardingTarget(fakeReq, user);
      } catch (tenantErr: any) {
        return c.json({
          success: false,
          code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          error: tenantErr.message
        }, (tenantErr.status || 403) as any);
      }

      const { tenantId } = target;
      if (tenantId === CANONICAL_SYSTEM_TENANT_ID) {
        return c.json({
          success: false,
          code: 'RESERVED_SYSTEM_TENANT',
          error: `Tenant '${CANONICAL_SYSTEM_TENANT_ID}' is reserved for platform operations.`
        }, 400);
      }

      const idempotencyKey = c.req.header('x-idempotency-key') || body?.idempotencyKey || `setup-${tenantId}-${Date.now()}`;
      const userId = user.id || user.email || user.role;

      const setupResult = await InitialStoreSetupService.executeSetup({
        tenantId,
        userId,
        idempotencyKey,
        secrets: reqSecrets
      });

      return c.json({
        success: true,
        message: 'Store onboarding and initial setup completed successfully.',
        setupResult
      }, 200);
    } catch (err: any) {
      console.error('[OnboardingRouter] Initial store setup failed:', err.message);
      const msg = String(err?.message || 'Initial store setup failed.');
      const status =
        err?.code === 'TRANSACTION_UNAVAILABLE' ||
        msg.includes('DATABASE_UNAVAILABLE') ||
        msg.includes('ONBOARDING_STATUS_UNAVAILABLE') ||
        msg.includes('TRANSACTION_UNAVAILABLE')
          ? 503
          : msg.includes('NOT_FOUND')
            ? 404
            : (msg.includes('ALREADY_COMPLETED') || msg.includes('INCOMPLETE_DRAFT') || msg.includes('INVALID_ONBOARDING_STATUS'))
              ? 400
              : (msg.includes('TRANSACTION_IN_PROGRESS') || msg.includes('SETUP_CONCURRENCY_CONFLICT') || msg.includes('FENCING_TOKEN_SUPERSEDED'))
                ? 409
                : 500;
      const code = err?.code || (msg.includes(':') ? msg.split(':')[0].trim() : undefined);
      return c.json({ success: false, ...(code ? { code } : {}), error: msg }, status as any);
    }
  });

  // POST /api/v1/onboarding/maintenance - SuperAdmin-only permanent configuration maintenance with overwrite confirmation & revision history
  router.post('/onboarding/maintenance', EdgeAuthService.middleware('SuperAdmin'), async (c) => {
    try {
      const user = (c as any).get('user');
      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      if (!user || user.role !== 'SuperAdmin') {
        return c.json({
          success: false,
          code: 'FORBIDDEN_SUPERADMIN_ONLY',
          error: 'Forbidden: Only SuperAdmin can perform vendor onboarding maintenance overwrites.'
        }, 403);
      }

      const body = await c.req.json().catch(() => ({}));
      let target: { tenantId: string; isSuperAdmin: boolean };
      try {
        const fakeReq = {
          header: (name: string) => c.req.header(name),
          query: c.req.query(),
          body
        };
        target = resolveOnboardingTarget(fakeReq, user);
      } catch (tenantErr: any) {
        return c.json({
          success: false,
          code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          error: tenantErr.message
        }, (tenantErr.status || 403) as any);
      }

      const draftData = body.draftData || body.draft;
      const validationResult = validateDraftStructure(draftData);
      if (!validationResult.valid) {
        return c.json({
          success: false,
          code: 'INVALID_DRAFT_STRUCTURE',
          error: validationResult.error
        }, 400);
      }

      const draftJson = JSON.stringify(draftData);
      if (draftJson.length > 64 * 1024) {
        return c.json({
          success: false,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Maintenance configuration payload exceeds 64KB limit.'
        }, 413);
      }

      const expectedConfigVersion = body.expectedConfigVersion !== undefined && body.expectedConfigVersion !== null
        ? Number(body.expectedConfigVersion)
        : undefined;

      const maintenanceResult = await InitialStoreSetupService.executeSuperAdminMaintenance({
        tenantId: target.tenantId,
        actorId: String(user.id || user.email || 'SuperAdmin'),
        actorEmail: String(user.email || ''),
        actorRole: user.role,
        draftData,
        confirmOverwrite: body.confirmOverwrite === true,
        reason: String(body.reason || ''),
        expectedConfigVersion,
        secrets: reqSecrets
      });

      return c.json({
        success: true,
        mode: 'SUPERADMIN_MAINTENANCE',
        message: 'Vendor store configuration updated atomically with revision preservation.',
        maintenanceResult
      }, 200);
    } catch (err: any) {
      const msg = String(err?.message || 'SuperAdmin maintenance update failed.');
      const code = err?.code || (msg.includes(':') ? msg.split(':')[0].trim() : 'MAINTENANCE_UPDATE_FAILED');
      const status =
        code === 'FORBIDDEN_SUPERADMIN_ONLY' ? 403 :
        code === 'TRANSACTION_UNAVAILABLE' || code === 'DATABASE_UNAVAILABLE' || code === 'ONBOARDING_STATUS_UNAVAILABLE' ? 503 :
        code === 'TENANT_NOT_FOUND' || code === 'TEMPLATE_NOT_FOUND' ? 404 :
        code === 'CONCURRENT_MODIFICATION_CONFLICT' ? 409 :
        (
          code === 'RESERVED_SYSTEM_TENANT' ||
          code === 'CONFIRMATION_REQUIRED' ||
          code === 'CHANGE_REASON_REQUIRED' ||
          code === 'INVALID_REASON' ||
          code === 'INCOMPLETE_DRAFT' ||
          code === 'INVALID_TENANT_ID' ||
          code === 'INVALID_PAYMENT_METHOD'
        ) ? 400 : 500;

      return c.json({
        success: false,
        code,
        error: msg
      }, status as any);
    }
  });

  // GET /api/v1/onboarding/revisions - Retrieve preserved configuration revisions for a tenant (SuperAdmin only)
  router.get('/onboarding/revisions', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      if (!user || user.role !== 'SuperAdmin') {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_SUPERADMIN_ONLY',
          error: 'Forbidden: Only SuperAdmin can view configuration revision history.'
        });
      }

      let target: { tenantId: string; isSuperAdmin: boolean };
      try {
        target = resolveOnboardingTarget(req, user);
      } catch (tenantErr: any) {
        return res.status(tenantErr.status || 403).json({
          success: false,
          code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          error: tenantErr.message
        });
      }

      const limit = Number(req.query?.limit || 25);
      const revisions = await InitialStoreSetupService.listConfigRevisions(target.tenantId, limit);

      return res.status(200).json({
        success: true,
        tenantId: target.tenantId,
        revisions
      });
    } catch (err: any) {
      const msg = String(err?.message || 'Failed to retrieve configuration revisions.');
      const status = msg.includes('DATABASE_UNAVAILABLE') ? 503 : 500;
      return res.status(status).json({
        success: false,
        code: status === 503 ? 'DATABASE_UNAVAILABLE' : 'REVISION_FETCH_FAILED',
        error: msg
      });
    }
  }));
}
