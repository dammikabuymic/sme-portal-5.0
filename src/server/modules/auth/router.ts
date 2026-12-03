import { Hono } from 'hono';
import { registerAuthSessionRoutes } from './authSessionRoutes';
import { registerAuthCustomerRoutes } from './authCustomerRoutes';
import { registerAuthUserManagementRoutes } from './authUserManagementRoutes';

export function createAuthRouter(): Hono {
  const router = new Hono();

  // 1. Session authentication, JWT validation, and password lifecycle routes
  registerAuthSessionRoutes(router);

  // 2. Customer availability checks, OTP dispatch/verification, registration, and orders
  registerAuthCustomerRoutes(router);

  // 3. User management, provisioning, RBAC, password resets, and account removal
  registerAuthUserManagementRoutes(router);

  return router;
}
