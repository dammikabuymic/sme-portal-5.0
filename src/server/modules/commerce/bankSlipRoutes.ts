import { Hono } from 'hono';
import { registerBankSlipCustomerRoutes } from './bankSlipCustomerRoutes';
import { registerBankSlipAdminRoutes } from './bankSlipAdminRoutes';

export function registerBankSlipRoutes(router: Hono<any>): void {
  registerBankSlipCustomerRoutes(router);
  registerBankSlipAdminRoutes(router);
}
