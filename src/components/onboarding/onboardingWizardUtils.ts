import { Building2, Store, Settings, PackageOpen, CreditCard } from 'lucide-react';
import { OnboardingStepId, OnboardingDraft } from './types';

export interface MaintenanceTenantSummary {
  id: string;
  systemUid?: string;
  name: string;
  domain?: string | null;
  planType: string;
  lifecycleStatus?: string;
  onboardingStatus: string;
  onboardingCompletedAt?: string | null;
  setupTemplateVersion?: string | null;
  configVersion: number;
}

export interface ConfigRevisionRecord {
  id: string;
  tenantId: string;
  storeKey: string;
  revisionVersion: number;
  changedFields: Array<{ field: string; previous: any; next: any }>;
  actorId: string;
  actorEmail?: string | null;
  actorRole: string;
  operationMode: string;
  changeReason: string;
  onboardingStatusSnapshot: string;
  confirmedOverwrite: boolean;
  createdAt: string;
}

export interface MessageState {
  key?: string;
  params?: Record<string, string | number>;
  raw?: string;
}

export const STEP_DEFINITIONS: { id: OnboardingStepId; key: string; icon: any }[] = [
  { id: 'business_profile', key: 'step_business_profile', icon: Building2 },
  { id: 'industry_selection', key: 'step_industry_selection', icon: Store },
  { id: 'store_settings', key: 'step_store_settings', icon: Settings },
  { id: 'catalog_review', key: 'step_catalog_review', icon: PackageOpen },
  { id: 'payment_setup', key: 'step_payment_setup', icon: CreditCard }
];

export const DEFAULT_DRAFT: OnboardingDraft = {
  businessProfile: { businessName: '', displayName: '', contactEmail: '', contactPhone: '', address: '', city: '', country: 'Sri Lanka' },
  industrySelection: { industryId: 'spices_condiments' },
  storeSettings: { storeName: '', defaultCurrency: 'LKR', defaultLanguage: 'en', supportEmail: '' },
  catalogReview: { confirmedReview: false },
  paymentSetup: { paymentMethod: 'bank_transfer', bankName: '', accountHolder: '' }
};

export function getOnboardingAuthHeaders(tenantId?: string): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch {}
  if (tenantId) {
    headers['x-tenant-id'] = tenantId;
  }
  return headers;
}

export function createSetupIdempotencyKey(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `setup-${crypto.randomUUID()}`;
    }
  } catch {}
  return `setup-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function computeDraftDiffSummary(
  baseline: OnboardingDraft | null,
  current: OnboardingDraft,
  t: (key: string) => string
): Array<{ label: string; before: string; after: string }> {
  if (!baseline) return [];
  const rows: Array<{ label: string; before: string; after: string }> = [];
  const check = (labelKey: string, a: any, b: any) => {
    const strA = a === undefined || a === null || a === '' ? '—' : String(a);
    const strB = b === undefined || b === null || b === '' ? '—' : String(b);
    if (strA !== strB) {
      rows.push({ label: t(labelKey), before: strA, after: strB });
    }
  };
  check('diff_business_name', baseline.businessProfile?.businessName, current.businessProfile?.businessName);
  check('diff_display_name', baseline.businessProfile?.displayName, current.businessProfile?.displayName);
  check('diff_contact_email', baseline.businessProfile?.contactEmail, current.businessProfile?.contactEmail);
  check('diff_contact_phone', baseline.businessProfile?.contactPhone, current.businessProfile?.contactPhone);
  check('diff_address', baseline.businessProfile?.address, current.businessProfile?.address);
  check('diff_city', baseline.businessProfile?.city, current.businessProfile?.city);
  check('diff_country', baseline.businessProfile?.country, current.businessProfile?.country);
  check('diff_industry_template', baseline.industrySelection?.industryId, current.industrySelection?.industryId);
  check('diff_store_name', baseline.storeSettings?.storeName, current.storeSettings?.storeName);
  check('diff_currency', baseline.storeSettings?.defaultCurrency, current.storeSettings?.defaultCurrency);
  check('diff_language', baseline.storeSettings?.defaultLanguage, current.storeSettings?.defaultLanguage);
  check('diff_support_email', baseline.storeSettings?.supportEmail, current.storeSettings?.supportEmail);
  check('diff_payment_method', baseline.paymentSetup?.paymentMethod, current.paymentSetup?.paymentMethod);
  check('diff_bank_name', baseline.paymentSetup?.bankName, current.paymentSetup?.bankName);
  check('diff_account_holder', baseline.paymentSetup?.accountHolder, current.paymentSetup?.accountHolder);
  check('diff_account_number', baseline.paymentSetup?.accountNumber, current.paymentSetup?.accountNumber);
  return rows;
}
