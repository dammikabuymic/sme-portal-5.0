import { Hono } from 'hono';
import { HonoTenantEnv } from '../../middleware/tenantGuard';
import { registerCouponValidateRoutes } from './couponValidateRoutes';
import { registerCouponCrudRoutes } from './couponCrudRoutes';
import { registerPromoterRoutes } from './promoterRoutes';
import { registerPromotionEventRoutes } from './promotionEventRoutes';

export function createCouponsRouter() {
  const router = new Hono<HonoTenantEnv>();

  registerCouponValidateRoutes(router);
  registerCouponCrudRoutes(router);
  registerPromoterRoutes(router);
  registerPromotionEventRoutes(router);

  return router;
}
