import { Hono } from 'hono';
import { EMAIL_REGEX, isValidEmail, registerInquiriesRoutes } from './inquiriesRoutes';
import { registerReturnsRoutes } from './returnsRoutes';

export { EMAIL_REGEX, isValidEmail };

export function registerInquiriesAndReturnsRoutes(router: Hono<any>) {
  registerInquiriesRoutes(router);
  registerReturnsRoutes(router);
}
