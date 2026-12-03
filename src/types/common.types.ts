export interface LocalizedString {
  en: string;
  si?: string;
  ta?: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface UploadedImage {
  id: string;
  name: LocalizedString | string;
  url: string;
  uploadedAt: string;
  public_id?: string;
  folder?: string;
  capturedAt?: string;
  fileSize?: number;
}

export interface District {
  id: string;
  name: LocalizedString | string;
  province?: string;
  deliveryFee: number;
  deliveryCharge?: number;
  deliveryTime: string;
  estimatedDays?: string;
  isActive?: boolean;
  tenantId?: string;
}

export interface Courier {
  id: string;
  name: string;
  trackingUrl?: string;
  trackingUrlTemplate?: string;
  baseRate: number;
  firstKgRate?: number;
  additionalKgRate?: number;
  phone?: string;
  hotline?: string;
  website?: string;
  isActive?: boolean;
  rates?: Record<string, any>;
  tenantId?: string;
}

export interface Staff {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'manager' | 'finance' | 'support' | 'staff' | 'fulfillment' | 'inventory' | 'accountant' | string;
  roles?: string[];
  permissions?: string[];
  active: boolean;
  isActive?: boolean;
  tenantId?: string;
  lastLogin?: string;
  lastIp?: string;
  activeSessionId?: string;
}

export interface PickupLocation {
  id: string;
  name: string;
  address: string;
  city?: string;
  phone: string;
  hours: string;
  isActive?: boolean;
  tenantId?: string;
}

export interface AuditLog {
  id: string;
  user: string;
  action: string;
  details: string;
  timestamp: string;
  userEmail?: string;
  userRole?: string;
  tenantId?: string;
}

export interface Glossary {
  id: string;
  term: string;
  definition: LocalizedString | string;
  category: string;
}
