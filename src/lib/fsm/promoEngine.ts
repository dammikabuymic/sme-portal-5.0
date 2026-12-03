import { Coupon } from '../../types';
import { FiniteStateMachineEngine } from './FiniteStateMachineEngine';

export const promoEngine = new FiniteStateMachineEngine<Coupon>('PROMOTION');

promoEngine.registerEvent({
  name: 'schedule_campaign',
  from: ['CAMPAIGN_DRAFT'],
  to: 'ACTIVE_PENDING'
});

promoEngine.registerEvent({
  name: 'launch_campaign',
  from: ['ACTIVE_PENDING'],
  to: 'CAMPAIGN_LIVE',
  guard: (coupon) => {
    if (coupon.startDate) {
      const start = new Date(coupon.startDate);
      const today = new Date();
      return today >= start;
    }
    return true;
  }
});

promoEngine.registerEvent({
  name: 'exhaust_budget',
  from: ['CAMPAIGN_LIVE'],
  to: 'LIMIT_EXHAUSTED',
  onTransition: async (coupon, ctx, db) => {
    const updatedCoupon = { ...coupon, isActive: false };
    return { updatedDb: db, entity: updatedCoupon };
  }
});

promoEngine.registerEvent({
  name: 'expire_campaign',
  from: ['CAMPAIGN_LIVE', 'ACTIVE_PENDING'],
  to: 'CAMPAIGN_EXPIRED',
  onTransition: async (coupon, ctx, db) => {
    const updatedCoupon = { ...coupon, isActive: false };
    return { updatedDb: db, entity: updatedCoupon };
  }
});
