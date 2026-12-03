import { LocalizedString } from './common.types';

export interface Coupon {
  id: string;
  customId?: string;
  code: string;
  name?: LocalizedString | string;
  subjectLine?: LocalizedString | string;
  description?: LocalizedString | string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrderAmount?: number;
  minOrderValue?: number;
  maxDiscountValue?: number;
  usageLimit?: number;
  usageCount?: number;
  usedCount?: number;
  startDate?: string;
  endDate?: string;
  expiresAt?: string;
  isActive: boolean;
  promoterId?: string;
  promoterName?: string;
  tenantId?: string;
}

export interface PromoterCampaignHistory {
  id: string;
  campaignName: string;
  couponCode: string;
  startDate: string;
  endDate: string;
  revenueGenerated: number;
  ordersCount: number;
  commissionEarned: number;
  status: 'active' | 'completed' | 'scheduled';
}

export interface ReferralPromoter {
  id: string;
  customId?: string;
  name: string;
  firstName?: string;
  lastName?: string;
  affiliatedInstitute?: string;
  email?: string;
  mobileNo?: string;
  whatsappNo?: string;
  referralCode: string;
  commissionRate: number;
  totalEarnings: number;
  isActive: boolean;
  createdAt?: string;
  campaignsHistory?: PromoterCampaignHistory[];
  tenantId?: string;
}

export interface AnnouncementBanner {
  id: string;
  customId?: string;
  title?: LocalizedString | string;
  subtitle?: LocalizedString | string;
  message?: LocalizedString | string;
  badge?: LocalizedString | string;
  bannerImage?: string;
  couponCode?: string;
  promoterId?: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  targetPage?: 'home' | 'catalog' | 'all';
  bgGradient?: string;
  textColor?: string;
  linkUrl?: string;
  ctaText?: LocalizedString | string;
  createdAt?: string;
  tenantId?: string;
}

export interface ReferralTracking {
  id: string;
  promoterId: string;
  promoterName?: string;
  customerId?: string;
  customerName?: string;
  orderId: string;
  orderNo?: string;
  orderTotal: number;
  couponCode?: string;
  commissionAmount: number;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  createdAt?: string;
}
