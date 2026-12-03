// Tenant Schema & Type Definitions for Neon / PostgreSQL
export interface TenantRecord {
  id: string;
  name: string;
  planType: 'free_trial' | 'basic' | 'pro' | 'custom';
  trialEndsAt: Date | string;
  maxCouriers: number;
  maxProducts: number;
  allowedCouriers: string[];
  allowedPaymentMethods: string[];
  features: TenantFeatures;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface TenantFeatures {
  onlineIpga: boolean;          // PayHere, WEBXPAY, Genie
  whatsappCheckout: boolean;    // Express 1-Click
  codSmsOtp: boolean;           // Fraud prevention SMS OTP
  serviceBooking: boolean;      // Time slot booking calendar
  bnplWidgets: boolean;         // Product page installment calculators
  b2bQuotes: boolean;           // RFQ form with uploads
  codRemittance: boolean;       // Courier cash held vs bank settlement matrix
  customSmsGateway: boolean;    // Dialog / Mobitel adapters
}
