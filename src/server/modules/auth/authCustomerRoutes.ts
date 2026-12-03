import { Hono } from 'hono';
import { registerAuthOtpRoutes } from './authOtpRoutes';
import { registerAuthCustomerCheckRoutes } from './authCustomerCheckRoutes';
import { registerAuthCustomerAccountRoutes } from './authCustomerAccountRoutes';
import { registerAuthCustomerGoogleRoutes } from './authCustomerGoogleRoutes';
import { registerAuthCustomerPortalRoutes } from './authCustomerPortalRoutes';

export { registerAuthOtpRoutes, registerAuthCustomerCheckRoutes };

export function registerAuthCustomerRoutes(router: Hono): void {
  // Customer Existence & Availability Verification Checks
  registerAuthCustomerCheckRoutes(router);

  // Multi-Channel OTP Dispatch & Verification Services
  registerAuthOtpRoutes(router);

  // Registration, Login, Logout
  registerAuthCustomerAccountRoutes(router);

  // Google OIDC Customer Authentication
  registerAuthCustomerGoogleRoutes(router);

  // Orders, Profile & Mobile Change Requests
  registerAuthCustomerPortalRoutes(router);
}
