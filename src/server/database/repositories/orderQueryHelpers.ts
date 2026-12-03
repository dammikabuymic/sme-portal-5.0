import { isProductionEnvironment } from '../../core/environment';

export function isProdEnv(): boolean {
  return isProductionEnvironment() || process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production';
}

export interface OrderItem {
  id: string;
  name: any;
  price: number;
  quantity: number;
  selectedVariant?: any;
  [key: string]: any;
}

export interface OrderStatusHistoryItem {
  status: string;
  fulfillment_status?: string;
  timestamp: string;
  note?: string;
}

export interface OrderEntity {
  id: string;
  userId?: string;
  customerName: string;
  customerFirstName?: string;
  customerSurname?: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItem[];
  total: number;
  status: string;
  shippingAddress: string;
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  addrLine2?: string;
  postalCode?: string;
  district: string;
  courier?: string;
  trackingNumber?: string;
  notes?: string;
  paymentMethod: string;
  shippingFee: number;
  couponCode?: string;
  payment_status?: string;
  bankSlipUrl?: string;
  bankSlipTiming?: 'now' | 'later';
  bankSlipUploadedAt?: string;
  bankSlipDetails?: any;
  bankSlipHistory?: any[];
  paymentVerifiedAt?: string;
  deliveredAt?: string;
  fulfillment_status?: string;
  last_courier_update?: string;
  riskScore?: number;
  isBlacklisted?: boolean;
  statusHistory?: OrderStatusHistoryItem[];
  tenantId?: string;
  createdAt?: string;
}

export function filterOrdersList(
  orders: OrderEntity[],
  options: { status?: string; search?: string; limit?: number }
): OrderEntity[] {
  let list = orders;

  if (options.status && options.status !== 'all') {
    list = list.filter(o => o.status === options.status || o.fulfillment_status === options.status);
  }
  if (options.search) {
    const q = options.search.toLowerCase().trim();
    const qDigits = q.replace(/[^0-9]/g, '');
    list = list.filter(o => {
      const oId = (o.id || '').toLowerCase();
      const oName = (o.customerName || '').toLowerCase();
      const oEmail = (o.customerEmail || '').toLowerCase().trim();
      const oPhone = (o.customerPhone || '').replace(/[^0-9]/g, '');

      if (q && oEmail === q) return true;
      if (qDigits && oPhone && (oPhone === qDigits || (oPhone.length >= 9 && qDigits.length >= 9 && oPhone.slice(-9) === qDigits.slice(-9)))) return true;
      if (oId.includes(q)) return true;
      if (oName.includes(q)) return true;
      if (oEmail.includes(q) || q.includes(oEmail)) return true;
      if (qDigits && oPhone && (oPhone.includes(qDigits) || qDigits.includes(oPhone))) return true;

      return false;
    });
  }
  if (options.limit && options.limit > 0) {
    list = list.slice(0, options.limit);
  }

  return list;
}
