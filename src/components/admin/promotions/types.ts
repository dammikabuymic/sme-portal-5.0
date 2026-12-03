import { StoreDatabase, Coupon, ReferralPromoter, ReferralTracking, AnnouncementBanner } from '../../../types';

export interface PromotionsTabProps {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage: 'en' | 'si' | 'ta';
  t: (key: string) => string;
}

export type PromoSubTab = 'coupons' | 'promoters' | 'tracking' | 'banner';
export type CouponStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE' | 'INACTIVE_CREATED' | 'PENDING' | 'DRAFT';
