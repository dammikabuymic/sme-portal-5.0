import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  resolveStrictCallerTenant
} from '../../middleware/tenantGuard';
import { IndustrySeedService } from '../../services/industrySeedService';

export function registerIndustrySampleDataRoutes(router: Hono): void {
  // GET /industries/sample-data/status - Diagnostic check on sample vs merchant records
  router.get('/industries/sample-data/status', EdgeAuthService.middleware('MerchantAdmin'), async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const tenantId = c.req.header('x-tenant-id') || 'default-tenant';
      const status = await IndustrySeedService.getSampleDataStatus(tenantId);
      return c.json({ success: true, status });
    } catch (err: any) {
      return c.json({ error: 'FAILED_TO_GET_STATUS', message: err.message }, 500);
    }
  });

  // POST /industries/sample-data/remove - Remove all sample seed products for current tenant
  router.post('/industries/sample-data/remove', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId, isSuperAdmin } = resolveStrictCallerTenant({
        user: (req as any).user,
        headerTenant: req.headers['x-tenant-id'] as string | undefined,
        queryTenant: req.query?.tenantId as string | undefined,
        bodyTenant: req.body?.tenantId as string | undefined
      });
      const result = await IndustrySeedService.removeSampleData(tenantId, { authorizedBySuperAdmin: isSuperAdmin });
      return res.status(200).json(result);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FAILED_TO_REMOVE_SAMPLE_DATA';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  // POST /industries/sample-data/restore - Generate or restore sample products for active industry
  router.post('/industries/sample-data/restore', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId, isSuperAdmin } = resolveStrictCallerTenant({
        user: (req as any).user,
        headerTenant: req.headers['x-tenant-id'] as string | undefined,
        queryTenant: req.query?.tenantId as string | undefined,
        bodyTenant: req.body?.tenantId as string | undefined
      });
      const industryId = req.body?.industryId;
      const result = await IndustrySeedService.restoreSampleData(tenantId, industryId, { authorizedBySuperAdmin: isSuperAdmin });
      return res.status(200).json(result);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FAILED_TO_RESTORE_SAMPLE_DATA';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  // POST /industries/sample-data/sweep - Sweep duplicates, test fixtures, and orphaned records
  router.post('/industries/sample-data/sweep', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId, isSuperAdmin } = resolveStrictCallerTenant({
        user: (req as any).user,
        headerTenant: req.headers['x-tenant-id'] as string | undefined,
        queryTenant: req.query?.tenantId as string | undefined,
        bodyTenant: req.body?.tenantId as string | undefined
      });
      const result = await IndustrySeedService.sweepDuplicateOrOrphanedData(tenantId, { authorizedBySuperAdmin: isSuperAdmin });
      return res.status(200).json(result);
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FAILED_TO_SWEEP_DATA';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  // GET /industries/sample-data/preview-cleanup - Preview unreferenced sample data eligible for removal
  router.get('/industries/sample-data/preview-cleanup', EdgeAuthService.middleware('MerchantAdmin'), async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const tenantId = c.req.header('x-tenant-id') || 'default-tenant';
      const preview = await IndustrySeedService.previewSampleCleanup(tenantId);
      return c.json({ success: true, preview });
    } catch (err: any) {
      return c.json({ error: 'FAILED_TO_PREVIEW_CLEANUP', message: err.message }, 500);
    }
  });

  // POST /industries/sample-data/restoration-request - Submit an admin request for sample restoration
  router.post('/industries/sample-data/restoration-request', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId, isSuperAdmin } = resolveStrictCallerTenant({
        user: (req as any).user,
        headerTenant: req.headers['x-tenant-id'] as string | undefined,
        queryTenant: req.query?.tenantId as string | undefined,
        bodyTenant: req.body?.tenantId as string | undefined
      });
      const { industryId, reason } = req.body || {};
      if (!industryId) {
        return res.status(400).json({ error: 'MISSING_PARAM', message: 'industryId is required.' });
      }
      const requester = (req as any).user?.email || 'Admin Requester';
      const request = await IndustrySeedService.createRestorationRequest({
        tenantId,
        industryId,
        requester,
        reason: reason || 'Business testing or initial onboarding',
        authorizedBySuperAdmin: isSuperAdmin
      });
      return res.status(200).json({ success: true, request });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'FAILED_TO_CREATE_RESTORATION_REQUEST';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  // GET /industries/sample-data/restoration-requests - List restoration requests
  router.get('/industries/sample-data/restoration-requests', EdgeAuthService.middleware('MerchantAdmin'), async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const tenantId = c.req.header('x-tenant-id') || 'default-tenant';
      const requests = IndustrySeedService.listRestorationRequests(tenantId);
      return c.json({ success: true, requests });
    } catch (err: any) {
      return c.json({ error: 'FAILED_TO_LIST_REQUESTS', message: err.message }, 500);
    }
  });

  // POST /industries/sample-data/restoration-review - Super Admin approves or rejects restoration
  router.post('/industries/sample-data/restoration-review', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const { requestId, approved, comments } = req.body || {};
      if (!requestId || typeof approved !== 'boolean') {
        return res.status(400).json({ error: 'INVALID_PARAMS', message: 'requestId and boolean approved are required.' });
      }
      const reviewer = (req as any).user?.email || 'SuperAdmin Authority';
      const result = await IndustrySeedService.reviewRestorationRequest({
        requestId,
        approved,
        reviewer,
        comments
      });
      return res.status(200).json({ success: true, ...result });
    } catch (err: any) {
      return res.status(500).json({ error: 'FAILED_TO_REVIEW_REQUEST', message: err.message });
    }
  }));

  // GET /industries/trial/status - Server-enforced 3-month free-trial entitlement check
  router.get('/industries/trial/status', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const tenantId = c.req.header('x-tenant-id') || 'default-tenant';
      const entitlement = await IndustrySeedService.getTrialEntitlement(tenantId);
      return c.json({ success: true, entitlement });
    } catch (err: any) {
      return c.json({ error: 'FAILED_TO_GET_TRIAL_STATUS', message: err.message }, 500);
    }
  });
}
