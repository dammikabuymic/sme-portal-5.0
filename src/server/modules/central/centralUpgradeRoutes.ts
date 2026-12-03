import { Hono } from 'hono';
import { readDatabase } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { validateAndResolvePlan } from '../../core/environment';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  getTenantFromDb,
  rejectSuperAdminBusinessOp,
  requireOnboardingCompleted,
  tenantContextMiddleware
} from '../../middleware/tenantGuard';
import { UpgradeRequestRepository, UpgradeRequestType } from '../../database/repositories/upgradeRequestRepository';

export function registerCentralUpgradeRoutes(router: Hono): void {
  // POST /api/v1/upgrades/request - MerchantAdmin submits a pending plan, variant, banner, feature, or admin quota upgrade request
  router.post(
    '/upgrades/request',
    EdgeAuthService.middleware('MerchantAdmin'),
    requireOnboardingCompleted(),
    tenantContextMiddleware,
    rejectSuperAdminBusinessOp('SuperAdmin cannot submit merchant upgrade requests.'),
    async (c) => {
      try {
        const caller = (c as any).get('jwtPayload') || (c as any).get('user');
        if (!caller?.email) {
          return c.json({ success: false, error: 'Unauthorized.' }, 401);
        }

        const tenantCtx = (c as any).get('tenant');
        const tenantId = resolveCanonicalTenantId(tenantCtx?.id || caller.tenantId || 'default-tenant');
        const body = await c.req.json().catch(() => ({}));

        const rawType = String(body.requestType || '').trim();
        const normalizedType =
          rawType === 'variant_slots'
            ? 'variant_capacity'
            : rawType === 'banner_slots'
              ? 'banner_quota'
              : rawType;

        const validTypes: UpgradeRequestType[] = [
          'plan_upgrade',
          'variant_capacity',
          'banner_quota',
          'feature_unlock',
          'admin_quota'
        ];
        const requestType: UpgradeRequestType = validTypes.includes(normalizedType as UpgradeRequestType)
          ? (normalizedType as UpgradeRequestType)
          : 'plan_upgrade';

        const tenantRow = await getTenantFromDb(tenantId);
        const currentPlan = String(tenantRow?.planType || 'pro');
        const storeName = String(tenantRow?.name || body.storeName || 'Merchant Store');

        const created = await UpgradeRequestRepository.createRequest({
          installationId: String(body.installationId || (tenantRow as any)?.installationId || 'default-inst'),
          tenantId,
          storeName,
          requesterEmail: caller.email,
          requesterName: caller.name || caller.email,
          requesterRole: caller.role,
          requestType,
          currentPlan,
          targetPlan: body.targetPlan ? validateAndResolvePlan(String(body.targetPlan)).plan : undefined,
          requestedBundle: typeof body.requestedBundle === 'number' ? body.requestedBundle : undefined,
          requestedLimits:
            body.requestedLimits && typeof body.requestedLimits === 'object'
              ? body.requestedLimits
              : body.requestedValue && typeof body.requestedValue === 'object'
                ? body.requestedValue
                : undefined,
          requestedFeatures: Array.isArray(body.requestedFeatures) ? body.requestedFeatures : undefined,
          note: body.note ? String(body.note) : body.reason ? String(body.reason) : undefined
        });

        return c.json({
          success: true,
          message: 'Upgrade request submitted for SuperAdmin approval.',
          request: created
        }, 201);
      } catch (err: any) {
        return c.json({ success: false, error: err?.message || 'Failed to submit upgrade request.' }, 500);
      }
    }
  );

  // GET /api/v1/upgrades/requests - MerchantAdmin/Staff reads own tenant requests; SuperAdmin reads all
  router.get(
    '/upgrades/requests',
    EdgeAuthService.middleware('Staff'),
    tenantContextMiddleware,
    async (c) => {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      try {
        const caller = (c as any).get('jwtPayload') || (c as any).get('user');
        const statusFilter = c.req.query('status');
        const queryTenant = c.req.query('tenantId');

        const tenantId = caller?.role === 'SuperAdmin'
          ? (queryTenant || undefined)
          : (caller?.tenantId || 'default-tenant');

        const requests = await UpgradeRequestRepository.listRequests({
          tenantId,
          status: statusFilter || undefined
        });

        return c.json({
          success: true,
          count: requests.length,
          pendingCount: requests.filter((r) => r.status === 'pending').length,
          requests
        }, 200);
      } catch (err: any) {
        return c.json({ success: false, error: err?.message || 'Failed to list upgrade requests.' }, 500);
      }
    }
  );

  const handleReviewUpgradeRequest = async (c: any) => {
    try {
      const id = c.req.param('id') || '';
      const caller = (c as any).get('jwtPayload') || (c as any).get('user');
      const body = await c.req.json().catch(() => ({}));
      const rawDecision = String(body.decision || body.status || '').trim().toLowerCase();
      if (rawDecision !== 'approved' && rawDecision !== 'rejected') {
        return c.json({
          success: false,
          code: 'INVALID_DECISION',
          error: "Decision must be 'approved' or 'rejected'."
        }, 400);
      }

      const reqSecrets = ((c as any).get('requestSecrets') || c.env) as Record<string, any> | undefined;
      const result = await UpgradeRequestRepository.reviewRequest(
        id,
        {
          decision: rawDecision,
          reviewerEmail: caller?.email || 'SuperAdmin',
          reviewerId: caller?.id,
          reviewNote: body.reviewNote ? String(body.reviewNote) : undefined,
          overridePlan: body.overridePlan ? validateAndResolvePlan(String(body.overridePlan)).plan : undefined,
          overrideLimits: body.overrideLimits && typeof body.overrideLimits === 'object' ? body.overrideLimits : undefined,
          overrideFeatures: body.overrideFeatures && typeof body.overrideFeatures === 'object' ? body.overrideFeatures : undefined
        },
        reqSecrets
      );

      if (!result.success) {
        const status = result.code === 'REQUEST_NOT_FOUND' ? 404 : result.code === 'ALREADY_REVIEWED' ? 409 : 400;
        return c.json({ success: false, code: result.code, error: result.error }, status);
      }

      if (result.request?.requesterEmail) {
        try {
          const { EmailService } = await import('../../services/emailService');
          await EmailService.sendUpgradeDecisionEmail({
            to: result.request.requesterEmail,
            adminName: result.request.requesterName,
            tenantName: result.request.storeName || result.request.tenantId,
            requestId: result.request.id,
            decision: rawDecision,
            planType: result.request.targetPlan || result.request.currentPlan,
            reviewNote: body.reviewNote ? String(body.reviewNote) : undefined,
            contextEnv: reqSecrets || (c.env as any) || process.env
          });
        } catch (emailErr: any) {
          console.warn('[CentralUpgrade] Failed to dispatch upgrade decision email via Resend:', emailErr?.message);
        }
      }

      return c.json({
        success: true,
        message: rawDecision === 'approved'
          ? 'Upgrade request approved and entitlements activated.'
          : 'Upgrade request rejected.',
        request: result.request,
        applied: result.applied
      }, 200);
    } catch (err: any) {
      return c.json({ success: false, error: err?.message || 'Failed to review upgrade request.' }, 500);
    }
  };

  // POST /api/v1/upgrades/:id/review - SuperAdmin approves or rejects any upgrade request
  router.post('/upgrades/:id/review', EdgeAuthService.middleware('SuperAdmin'), handleReviewUpgradeRequest);

  // GET /api/v1/central/upgrade-requests & POST /api/v1/central/upgrade-requests/:id/review (SuperAdmin portal aliases)
  router.get('/central/upgrade-requests', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const tenantId = c.req.query('tenantId') || undefined;
      const status = c.req.query('status') || undefined;
      const requests = await UpgradeRequestRepository.listRequests({ tenantId, status });
      return c.json({
        success: true,
        count: requests.length,
        pendingCount: requests.filter((r) => r.status === 'pending').length,
        requests
      }, 200);
    } catch (err: any) {
      return c.json({ success: false, error: err?.message || 'Failed to load central upgrade requests.' }, 500);
    }
  });
  router.post('/central/upgrade-requests/:id/review', handleReviewUpgradeRequest);

  // Void unused readDatabase import warning check if unused -> actually not imported unused
  void readDatabase;
}
