import { Hono } from 'hono';
import { registerCsrlmpPolicyRoutes } from './csrlmpPolicyRoutes';
import { registerCsrlmpAuthAndSyncRoutes } from './csrlmpAuthAndSyncRoutes';

export function createCsrlmpRouter() {
  const router = new Hono();

  registerCsrlmpPolicyRoutes(router);
  registerCsrlmpAuthAndSyncRoutes(router);

  return router;
}
