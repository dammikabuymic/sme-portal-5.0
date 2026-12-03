import { Hono } from 'hono';
import { EdgeAuthService } from '../../../services/authService';
import { rateLimit } from '../../security/rateLimiter';
import {
  resolveTenantOnboardingState,
  resolveStrictCallerTenant
} from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { handleOnboardingMediaUpload } from './mediaOnboardingUpload';
import { handleStandardStoreMediaUpload } from './mediaStoreUpload';
import { registerMediaCloudinaryRoutes } from './mediaCloudinaryRoutes';

export function createMediaRouter() {
  const router = new Hono<{ Variables: { user?: any; jwtPayload?: any } }>();

  // Shared Upload Handler for /upload and /cloudinary/upload (PNG, JPG, PDF; Max 5MB)
  const handleUpload = async (c: any) => {
    const user = c.get('user');
    if (!user || (!user.id && !user.email)) {
      return c.json({ error: 'UNAUTHORIZED', message: 'Authentication is required.' }, 401);
    }

    if (user.role === 'SuperAdmin') {
      return c.json({
        success: false,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        message: 'Access denied: SuperAdmin cannot perform merchant media operations.'
      }, 403);
    }

    let body: any = {};
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'INVALID_JSON', message: 'Invalid upload request payload.' }, 400);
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

    const { image, folder, fileName, orderId, destinationAccountId, purpose } = body || {};
    if (!image || typeof image !== 'string') {
      return c.json({ error: 'EMPTY_FILE', message: 'No file data provided.' }, 400);
    }

    if (!onboardingResolution.completed) {
      return handleOnboardingMediaUpload(c, {
        user,
        resolvedTenantId,
        onboardingStatus: onboardingResolution.status || undefined,
        onboardingReason: onboardingResolution.reason,
        image,
        folder,
        fileName,
        purpose
      });
    }

    return handleStandardStoreMediaUpload(c, {
      user,
      resolvedTenantId,
      image,
      folder,
      fileName,
      orderId,
      destinationAccountId,
      purpose
    });
  };

  router.post(
    '/upload',
    EdgeAuthService.middleware(),
    rateLimit({ limit: 20, windowSeconds: 60, keyPrefix: 'rl:upload' }),
    handleUpload
  );
  router.post(
    '/cloudinary/upload',
    EdgeAuthService.middleware(),
    rateLimit({ limit: 20, windowSeconds: 60, keyPrefix: 'rl:upload' }),
    handleUpload
  );

  registerMediaCloudinaryRoutes(router);

  return router;
}
