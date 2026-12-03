import { Hono } from 'hono';
import { EMAIL_REGEX, isValidEmail } from './inquiriesRepositoryHelpers';
import { registerPublicAndCustomerInquiryRoutes } from './inquiriesPublicAndCustomerRoutes';
import { registerInquiryThreadAndAdminRoutes } from './inquiriesThreadAndAdminRoutes';

export { EMAIL_REGEX, isValidEmail };

export function registerInquiriesRoutes(router: Hono<any>) {
  registerPublicAndCustomerInquiryRoutes(router);
  registerInquiryThreadAndAdminRoutes(router);
}
