import type { CommercialPlan } from '../../core/environment';

export type UpgradeRequestType =
  | 'plan_upgrade'
  | 'variant_capacity'
  | 'admin_quota'
  | 'feature_unlock'
  | 'banner_quota';

export interface UpgradeRequestedLimits {
  variantsPerProduct?: number;
  products?: number;
  couriers?: number;
  banners?: number;
  adminUsers?: number;
  categories?: number;
  bankAccounts?: number;
  pickupLocations?: number;
  deliveryDistricts?: number;
}

export interface PlatformUpgradeRequest {
  id: string;
  installationId: string;
  tenantId: string;
  storeName?: string;
  requestType: UpgradeRequestType;
  currentPlan: string;
  targetPlan?: CommercialPlan;
  requestedBundle?: number;
  requestedLimits?: UpgradeRequestedLimits;
  requestedFeatures?: string[];
  requesterEmail: string;
  requesterName?: string;
  requesterRole?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  appliedPlan?: CommercialPlan;
  appliedLimits?: Record<string, number>;
}
