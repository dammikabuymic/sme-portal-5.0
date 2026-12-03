import { Hono } from 'hono';
import { CentralConfig } from './types';
import { EdgeAuthService } from '../../../services/authService';
import { registerCentralSyncRoutes } from './centralSyncRoutes';
import { registerCentralVendorRoutes } from './centralVendorRoutes';
import { registerCentralVendorLifecycleRoutes } from './centralVendorLifecycleRoutes';
import { registerCentralSupportRoutes } from './centralSupportRoutes';
import { registerCentralUpgradeRoutes } from './centralUpgradeRoutes';
import { registerCentralTelemetryRoutes } from './centralTelemetryRoutes';

export type { CentralConfig };

export function createCentralRouter(): Hono {
  const router = new Hono();

  // All Central Management router endpoints require SuperAdmin role
  router.use('/central/*', EdgeAuthService.middleware('SuperAdmin'));

  registerCentralSyncRoutes(router);
  registerCentralVendorRoutes(router);
  registerCentralVendorLifecycleRoutes(router);
  registerCentralSupportRoutes(router);
  registerCentralUpgradeRoutes(router);
  registerCentralTelemetryRoutes(router);

  return router;
}
