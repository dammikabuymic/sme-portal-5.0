import { Hono } from 'hono';
import { getCachedDb, readDatabase } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import {
  getCloudinaryConfig,
  destroyCloudinaryAsset,
  createCloudinaryFolderRest
} from '../../services/cloudinaryService';
import { isAssetReferencedInSlips } from '../../services/bankSlipService';
import {
  resolveTenantOnboardingState,
  requireOnboardingCompleted,
  resolveStrictCallerTenant
} from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { isStaffOrAdminUser } from './mediaStoreUpload';

export function registerMediaCloudinaryRoutes(router: Hono<any>): void {
  // Authenticated Protected Receipt Proxy (/receipt-file and /cloudinary/receipt-file)
  const handleReceiptProxy = async (c: any) => {
    const user = c.get('user');
    if (!user || (!user.id && !user.email)) {
      return c.json({ error: 'UNAUTHORIZED', message: 'Authentication is required.' }, 401);
    }

    if (user.role === 'SuperAdmin') {
      return c.json({
        success: false,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'Access denied: SuperAdmin cannot access receipt documents.'
      }, 403);
    }

    let resolvedTenantId: string;
    try {
      const resolved = resolveStrictCallerTenant({
        user,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId')
      });
      resolvedTenantId = resolveCanonicalTenantId(resolved.tenantId);
    } catch (tenantErr: any) {
      return c.json({
        success: false,
        code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
        error: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
        message: tenantErr.message
      }, (tenantErr.statusCode || tenantErr.status || 403) as any);
    }

    const onboardingResolution = await resolveTenantOnboardingState(resolvedTenantId);
    if (onboardingResolution.unavailable) {
      return c.json({
        success: false,
        code: 'ONBOARDING_STATUS_UNAVAILABLE',
        error: 'ONBOARDING_STATUS_UNAVAILABLE',
        reason: onboardingResolution.reason,
        message: onboardingResolution.message
      }, 503);
    }
    if (!onboardingResolution.completed) {
      return c.json({
        success: false,
        code: 'STORE_SETUP_REQUIRED',
        error: 'STORE_SETUP_REQUIRED',
        reason: onboardingResolution.reason,
        message: 'Store setup must be completed before accessing bank deposit receipts.'
      }, 403);
    }

    const url = c.req.query('url');
    const slipId = c.req.query('slipId');
    const download = c.req.query('download') === '1';

    const { resolveAndFetchProtectedReceipt } = await import('../../services/receiptProxyService');
    const result = await resolveAndFetchProtectedReceipt({
      caller: {
        id: String(user.id || user.email),
        email: user.email,
        role: user.role,
        tenantId: user.tenantId
      },
      url,
      slipId,
      download,
      contextEnv: c.get('requestSecrets') || c.env
    });

    if (!result.ok || !result.body) {
      return c.json(
        { error: result.code || 'RECEIPT_PROXY_ERROR', message: result.message || 'Unable to load receipt.' },
        result.statusCode as any
      );
    }

    return new Response(result.body as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': result.contentType || 'application/octet-stream',
        'Content-Disposition': result.contentDisposition || 'inline',
        'Cache-Control': result.cacheControl || 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  };

  router.get('/receipt-file', EdgeAuthService.middleware(), handleReceiptProxy);
  router.get('/cloudinary/receipt-file', EdgeAuthService.middleware(), handleReceiptProxy);

  // Create remote folder on Cloudinary (Staff/Admin only)
  router.post('/cloudinary/create-folder', EdgeAuthService.middleware(), requireOnboardingCompleted(), async (c: any) => {
    const user = c.get('user');
    if (user?.role === 'SuperAdmin') {
      return c.json({
        success: false,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'Access denied: SuperAdmin cannot perform merchant media operations.'
      }, 403);
    }
    if (!isStaffOrAdminUser(user)) {
      return c.json({ error: 'FORBIDDEN', message: 'Staff or Administrator role required.' }, 403);
    }

    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON' }, 400);
    }

    const { folderName } = body || {};
    if (!folderName || typeof folderName !== 'string') {
      return c.json({ error: 'MISSING_FOLDER_NAME', message: 'Folder name is required.' }, 400);
    }

    if (folderName.includes('..') || folderName.includes('\\')) {
      return c.json({ error: 'INVALID_FOLDER_NAME', message: 'Folder name contains invalid characters or traversal.' }, 403);
    }

    const cloudCheck = getCloudinaryConfig(c.get('requestSecrets') || c.env);
    if (!cloudCheck.configured || !cloudCheck.config) {
      return c.json(
        {
          error: 'CLOUDINARY_NOT_CONFIGURED',
          message: cloudCheck.reason || 'Cloudinary credentials are not configured.'
        },
        503
      );
    }

    try {
      const cleanFolder = folderName.trim().toLowerCase().replace(/[^a-z0-9_/-]/g, '-');
      const result = await createCloudinaryFolderRest(cleanFolder, cloudCheck.config);
      return c.json({ success: true, folder: cleanFolder, result }, 200);
    } catch (err: any) {
      return c.json({ error: 'CREATE_FOLDER_FAILED', message: err.message }, 500);
    }
  });

  // Remote Delete asset from Cloudinary (Staff/Admin only; blocks active catalog or bank_slips references)
  router.post('/cloudinary/delete', EdgeAuthService.middleware(), requireOnboardingCompleted(), async (c: any) => {
    const user = c.get('user');
    if (user?.role === 'SuperAdmin') {
      return c.json({
        success: false,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'Access denied: SuperAdmin cannot perform merchant media operations.'
      }, 403);
    }
    if (!isStaffOrAdminUser(user)) {
      return c.json({ error: 'FORBIDDEN', message: 'Staff or Administrator role required.' }, 403);
    }

    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON' }, 400);
    }

    let resolvedTenantId: string;
    try {
      const resolved = resolveStrictCallerTenant({
        user,
        headerTenant: c.req.header('x-tenant-id'),
        queryTenant: c.req.query('tenantId'),
        bodyTenant: body?.tenantId
      });
      resolvedTenantId = resolveCanonicalTenantId(resolved.tenantId);
    } catch (tenantErr: any) {
      return c.json({
        success: false,
        code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
        error: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
        message: tenantErr.message
      }, (tenantErr.statusCode || tenantErr.status || 403) as any);
    }

    const { public_id, url, resource_type } = body || {};
    if (!public_id || typeof public_id !== 'string') {
      return c.json({ error: 'MISSING_PUBLIC_ID', message: 'public_id is required.' }, 400);
    }

    if (public_id.includes('..') || public_id.includes('\\')) {
      return c.json({ error: 'INVALID_PUBLIC_ID', message: 'public_id contains invalid characters or traversal.' }, 403);
    }

    try {
      const referencedInSlip = await isAssetReferencedInSlips(public_id);
      if (referencedInSlip) {
        return c.json({
          error: 'ASSET_IN_USE',
          message: `Asset '${public_id}' is referenced as financial bank slip evidence and cannot be manually deleted.`
        }, 409);
      }

      const { ConfigurationRepository } = await import('../../database/repositories/configurationRepository');
      let liveConfig: any = {};
      try {
        liveConfig = await ConfigurationRepository.getConfig(resolvedTenantId);
      } catch {
        liveConfig = readDatabase().config || {};
      }
      const db = getCachedDb() || readDatabase();
      const contentJson = JSON.stringify({
        config: liveConfig,
        cachedConfig: db.config || {},
        products: db.products || [],
        categories: db.categories || []
      });

      if (contentJson.includes(public_id) || (url && contentJson.includes(url))) {
        return c.json({
          error: 'ASSET_IN_USE',
          message: `Asset '${public_id}' is currently referenced in active store content and cannot be deleted.`
        }, 409);
      }

      const cloudCheck = getCloudinaryConfig(c.get('requestSecrets') || c.env);
      if (!cloudCheck.configured || !cloudCheck.config) {
        return c.json(
          {
            error: 'CLOUDINARY_NOT_CONFIGURED',
            message: cloudCheck.reason || 'Cloudinary credentials are not configured.'
          },
          503
        );
      }

      const result = await destroyCloudinaryAsset(public_id, cloudCheck.config, {
        resourceType: resource_type === 'raw' ? 'raw' : undefined
      });
      return c.json({ success: true, result }, 200);
    } catch (err: any) {
      return c.json({ error: 'DELETE_ASSET_FAILED', message: err.message }, 500);
    }
  });
}
