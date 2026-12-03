/**
 * Provider Adapter & Service Provider Interface Types
 * Platform-Neutral Payment & Logistics Provider Contracts
 */

export type PaymentCapability = 'CARD' | 'INSTALLMENTS' | 'BNPL' | 'QR' | 'BANK_TRANSFER' | 'REFUND';

export type NormalizedPaymentStatus = 
  | 'CREATED'
  | 'PENDING'
  | 'AUTHORIZED'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED'
  | 'UNKNOWN';

export interface PaymentInitializationRequest {
  orderId: string;
  amount: number;
  currency: 'LKR' | 'USD';
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  itemsDescription: string;
  returnUrl: string;
  cancelUrl: string;
  notifyUrl: string;
  metadata?: Record<string, any>;
}

export interface PaymentInitializationResult {
  success: boolean;
  provider: string;
  paymentId: string;
  redirectUrl?: string;
  formData?: Record<string, string>;
  rawResponse?: any;
  error?: string;
}

export interface PaymentVerificationRequest {
  paymentId: string;
  orderId: string;
  transactionId?: string;
  signature?: string;
  rawPayload?: any;
}

export interface PaymentVerificationResult {
  success: boolean;
  provider: string;
  paymentId: string;
  orderId: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: NormalizedPaymentStatus;
  signatureVerified: boolean;
  rawStatus?: string;
  message?: string;
}

export interface WebhookProcessingResult {
  success: boolean;
  provider: string;
  eventId: string;
  eventType: string;
  idempotencyKey: string;
  orderId?: string;
  transactionId?: string;
  paymentStatus?: NormalizedPaymentStatus;
  shipmentStatus?: NormalizedShipmentStatus;
  signatureVerified: boolean;
  message: string;
}

export interface PaymentProvider {
  id: string;
  name: string;
  category: 'payment';
  capabilities: PaymentCapability[];

  isConfigured(): boolean;
  initializePayment(req: PaymentInitializationRequest): Promise<PaymentInitializationResult>;
  verifyPayment(req: PaymentVerificationRequest): Promise<PaymentVerificationResult>;
  handleWebhook(headers: Record<string, string>, payload: any): Promise<WebhookProcessingResult>;
  verifySignature(headers: Record<string, string>, payload: any): Promise<boolean>;
}

// Logistics Types
export type LogisticsCapability = 'LABEL_GENERATION' | 'TRACKING' | 'RATE_CALCULATION' | 'PICKUP_SCHEDULE' | 'COD';

export type NormalizedShipmentStatus = 
  | 'PENDING'
  | 'PICKUP_SCHEDULED'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'FAILED'
  | 'RETURNED'
  | 'CANCELLED';

export interface ShippingRateRequest {
  originDistrict: string;
  destinationDistrict: string;
  weightKg: number;
  isCod: boolean;
  declaredValueLkr?: number;
}

export interface ShippingRateResult {
  success: boolean;
  provider: string;
  rateLkr: number;
  estimatedDays: number;
  codFeeLkr?: number;
}

export interface ShipmentCreationRequest {
  orderId: string;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  destinationDistrict: string;
  weightKg: number;
  isCod: boolean;
  codAmountLkr?: number;
  itemsSummary: string;
}

export interface ShipmentCreationResult {
  success: boolean;
  provider: string;
  shipmentId: string;
  trackingNumber: string;
  trackingUrl: string;
  labelUrl?: string;
  status: NormalizedShipmentStatus;
  error?: string;
}

export interface LogisticsProvider {
  id: string;
  name: string;
  category: 'logistics';
  capabilities: LogisticsCapability[];

  isConfigured(): boolean;
  calculateRate(req: ShippingRateRequest): Promise<ShippingRateResult>;
  createShipment(req: ShipmentCreationRequest): Promise<ShipmentCreationResult>;
  getShipmentStatus(trackingNumber: string): Promise<{ status: NormalizedShipmentStatus; lastLocation?: string; updatedAt: string }>;
}

export interface ProviderHealthStatus {
  id: string;
  name: string;
  category: 'payment' | 'logistics';
  configured: boolean;
  environment: 'sandbox' | 'production' | 'unconfigured';
  capabilities: string[];
  lastCheckTime: string;
  status: 'healthy' | 'degraded' | 'unconfigured';
}
