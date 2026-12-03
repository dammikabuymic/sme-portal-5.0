import { Hono } from 'hono';
import { registerAuthUserCrudRoutes } from './authUserCrudRoutes';
import { registerAuthUserSecurityRoutes } from './authUserSecurityRoutes';

export function registerAuthUserManagementRoutes(router: Hono): void {
  registerAuthUserCrudRoutes(router);
  registerAuthUserSecurityRoutes(router);
}
