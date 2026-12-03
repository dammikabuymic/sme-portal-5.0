import { PaymentInitializationResult } from '../providers/types';

export interface InMemoryReservation {
  id: string;
  orderId: string;
  tenantId: string;
  productId: string;
  quantity: number;
  status: 'RESERVED' | 'COMMITTED' | 'RELEASED';
  expiresAt: number;
}

export interface CheckoutItemInput {
  productId: string;
  quantity: number;
  variantSku?: string;
  selectedVariantSku?: string;
  selectedVariantName?: string;
}

export interface CalculatedCheckoutItem {
  productId: string;
  sku: string;
  variantSku?: string;
  variantName?: string;
  title: string;
  unitPriceLkr: number;
  quantity: number;
  lineTotalLkr: number;
  weightKg: number;
}

export interface CheckoutCalculationResult {
  orderId: string;
  tenantId: string;
  items: CalculatedCheckoutItem[];
  subtotalLkr: number;
  shippingFeeLkr: number;
  discountLkr: number;
  totalAmountLkr: number;
  currency: 'LKR';
  totalWeightKg: number;
}

export interface CreateOrderCheckoutRequest {
  orderId?: string;
  tenantId?: string;
  providerId: string;
  items: CheckoutItemInput[];
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  destinationDistrict: string;
  shippingAddress: string;
  fulfillmentType?: string;
  couponCode?: string;
}

export interface CreateOrderCheckoutResponse {
  success: boolean;
  orderId: string;
  calculation: CheckoutCalculationResult;
  paymentInitialization?: PaymentInitializationResult;
  reservationId?: string;
  error?: string;
}
