import { Hono } from 'hono';
import { HonoTenantEnv } from '../../middleware/tenantGuard';
import { registerOrderReadRoutes } from './orderReadRoutes';
import { registerOrderWriteRoutes } from './orderWriteRoutes';

export function createOrdersRouter() {
  const router = new Hono<HonoTenantEnv>();

  registerOrderReadRoutes(router);
  registerOrderWriteRoutes(router);

  return router;
}
