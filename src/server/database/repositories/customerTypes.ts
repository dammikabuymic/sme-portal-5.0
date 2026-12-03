export interface CustomerEntity {
  id: string;
  name: string;
  firstName?: string;
  surname?: string;
  email: string;
  phone?: string;
  address?: string;
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  addrLine2?: string;
  postalCode?: string;
  wishlist?: any[];
  riskScore?: number;
  isBlacklisted?: boolean;
  mobileLocked?: boolean;
  mobileChangeStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  requestedPhone?: string;
  mobileChangeReason?: string;
  mobileChangeRequestedAt?: string;
  mobileChangeReviewedBy?: string;
  mobileChangeReviewedAt?: string;
  tenantId?: string;
  createdAt?: string;
}
