import { Hono } from 'hono';
import { HonoTenantEnv } from '../../middleware/tenantGuard';
import { registerConfigStoreRoutes } from './configStoreRoutes';
import { registerConfigOperationsRoutes } from './configOperationsRoutes';

export function createConfigRouter() {
  const router = new Hono<HonoTenantEnv>();

  registerConfigStoreRoutes(router);
  registerConfigOperationsRoutes(router);

  return router;
}
