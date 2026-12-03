export type CommercialPlan = 'free_trial' | 'basic' | 'pro' | 'custom';

export interface PlanQuotas {
  maxProducts: number;
  maxCouriers: number;
  maxBanners: number;
  allowedCouriers: string[];
  allowedPaymentMethods: string[];
  maxAdminProfiles: number;
}

export interface PlanFeatures {
  onlineIpga: boolean;          // PayHere, WEBXPAY, Genie
  whatsappCheckout: boolean;    // Express 1-Click
  codSmsOtp: boolean;           // Fraud prevention SMS OTP
  serviceBooking: boolean;      // Time slot booking calendar
  bnplWidgets: boolean;         // Product page installment calculators
  b2bQuotes: boolean;           // RFQ form with uploads
  codRemittance: boolean;       // Courier cash held vs bank settlement matrix
  customSmsGateway: boolean;    // Dialog / Mobitel adapters
}

export interface PlanEntitlements {
  planType: CommercialPlan;
  displayName: string;
  quotas: PlanQuotas;
  features: PlanFeatures;
}

export const COMMERCIAL_PLANS: Record<CommercialPlan, PlanEntitlements> = {
  free_trial: {
    planType: 'free_trial',
    displayName: 'Free Trial',
    quotas: {
      maxProducts: 50,
      maxCouriers: 1,
      maxBanners: 1,
      allowedCouriers: ['koombiyo'],
      allowedPaymentMethods: ['cod', 'bank_transfer'],
      maxAdminProfiles: 1,
    },
    features: {
      onlineIpga: false,
      whatsappCheckout: false,
      codSmsOtp: false,
      serviceBooking: false,
      bnplWidgets: false,
      b2bQuotes: false,
      codRemittance: false,
      customSmsGateway: false,
    },
  },
  basic: {
    planType: 'basic',
    displayName: 'Basic Plan',
    quotas: {
      maxProducts: 200,
      maxCouriers: 2,
      maxBanners: 3,
      allowedCouriers: ['koombiyo', 'domex'],
      allowedPaymentMethods: ['cod', 'bank_transfer', 'call_to_order', 'payhere'],
      maxAdminProfiles: 2,
    },
    features: {
      onlineIpga: true,
      whatsappCheckout: true,
      codSmsOtp: false,
      serviceBooking: false,
      bnplWidgets: false,
      b2bQuotes: false,
      codRemittance: false,
      customSmsGateway: false,
    },
  },
  pro: {
    planType: 'pro',
    displayName: 'Pro Plan',
    quotas: {
      maxProducts: 1000,
      maxCouriers: 5,
      maxBanners: 10,
      allowedCouriers: ['koombiyo', 'domex', 'certis', 'fardar', 'prompt'],
      allowedPaymentMethods: ['cod', 'bank_transfer', 'call_to_order', 'payhere', 'webxpay', 'genie', 'koko', 'mintpay'],
      maxAdminProfiles: 5,
    },
    features: {
      onlineIpga: true,
      whatsappCheckout: true,
      codSmsOtp: true,
      serviceBooking: true,
      bnplWidgets: true,
      b2bQuotes: true,
      codRemittance: true,
      customSmsGateway: true,
    },
  },
  custom: {
    planType: 'custom',
    displayName: 'Custom Enterprise Plan',
    quotas: {
      maxProducts: 10000,
      maxCouriers: 10,
      maxBanners: 50,
      allowedCouriers: ['koombiyo', 'domex', 'certis', 'fardar', 'prompt', 'slpost'],
      allowedPaymentMethods: ['cod', 'bank_transfer', 'call_to_order', 'payhere', 'webxpay', 'genie', 'koko', 'mintpay'],
      maxAdminProfiles: 50,
    },
    features: {
      onlineIpga: true,
      whatsappCheckout: true,
      codSmsOtp: true,
      serviceBooking: true,
      bnplWidgets: true,
      b2bQuotes: true,
      codRemittance: true,
      customSmsGateway: true,
    },
  },
};

/**
 * Validates and normalizes plan name. Invalid or unknown plans return { plan: 'free_trial', isValid: false }.
 */
export function validateAndResolvePlan(rawPlan?: string | null): { plan: CommercialPlan; isValid: boolean } {
  if (!rawPlan || typeof rawPlan !== 'string') {
    return { plan: 'free_trial', isValid: false };
  }
  const clean = rawPlan.trim().toLowerCase();
  if (clean === 'free_trial' || clean === 'free' || clean === 'trial') {
    return { plan: 'free_trial', isValid: true };
  }
  if (clean === 'basic' || clean === 'standard') {
    return { plan: 'basic', isValid: true };
  }
  if (clean === 'pro' || clean === 'premium') {
    return { plan: 'pro', isValid: true };
  }
  if (clean === 'custom' || clean === 'enterprise') {
    return { plan: 'custom', isValid: true };
  }
  return { plan: 'free_trial', isValid: false };
}

export function getAuthoritativePlanEntitlements(plan?: string | null): PlanEntitlements {
  const { plan: resolved } = validateAndResolvePlan(plan);
  return COMMERCIAL_PLANS[resolved];
}

/**
 * Authoritative check whether a feature is permitted under a given commercial plan.
 */
export function isFeatureEntitled(plan: CommercialPlan, feature: keyof PlanFeatures): boolean {
  const planDef = COMMERCIAL_PLANS[plan] || COMMERCIAL_PLANS.free_trial;
  return Boolean(planDef.features[feature]);
}

/**
 * Authoritative check whether a payment method is permitted under a given commercial plan.
 */
export function isPaymentMethodEntitled(plan: CommercialPlan, method: string): boolean {
  const planDef = COMMERCIAL_PLANS[plan] || COMMERCIAL_PLANS.free_trial;
  return planDef.quotas.allowedPaymentMethods.map(m => m.toLowerCase()).includes(method.toLowerCase());
}

/**
 * Authoritative check whether a courier is permitted under a given commercial plan.
 */
export function isCourierEntitled(plan: CommercialPlan, courier: string): boolean {
  const planDef = COMMERCIAL_PLANS[plan] || COMMERCIAL_PLANS.free_trial;
  return planDef.quotas.allowedCouriers.map(c => c.toLowerCase()).includes(courier.toLowerCase());
}
