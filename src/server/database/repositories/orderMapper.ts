import { OrderEntity } from './orderRepository';

export function parseJsonOrValue(val: any): any {
  if (!val) return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
}

export function mapRowToOrderEntity(ord: any, tenantId: string = 'default-tenant'): OrderEntity {
  return {
    id: ord.id,
    userId: ord.user_id,
    customerName: ord.customer_name,
    customerFirstName: ord.customer_first_name || (ord.customer_name ? ord.customer_name.split(' ')[0] : ''),
    customerSurname: ord.customer_surname || (ord.customer_name ? ord.customer_name.split(' ').slice(1).join(' ') : ''),
    customerEmail: ord.customer_email,
    customerPhone: ord.customer_phone,
    items: parseJsonOrValue(ord.items) || [],
    total: Number(ord.total),
    status: ord.status,
    shippingAddress: ord.shipping_address,
    addrHomeNo: ord.addr_home_no || '',
    addrStreet: ord.addr_street || '',
    addrLine1: ord.addr_line1 || '',
    addrLine2: ord.addr_line2 || '',
    postalCode: ord.postal_code || '',
    district: ord.district,
    courier: ord.courier,
    trackingNumber: ord.tracking_number,
    notes: ord.notes,
    paymentMethod: ord.payment_method,
    shippingFee: Number(ord.shipping_fee || 0),
    couponCode: ord.coupon_code,
    payment_status: ord.payment_status || 'pending',
    bankSlipUrl: ord.bank_slip_url || undefined,
    bankSlipTiming: ord.bank_slip_timing || undefined,
    bankSlipUploadedAt: ord.bank_slip_uploaded_at ? new Date(ord.bank_slip_uploaded_at).toISOString() : undefined,
    bankSlipDetails: parseJsonOrValue(ord.bank_slip_details) || undefined,
    paymentVerifiedAt: ord.payment_verified_at ? new Date(ord.payment_verified_at).toISOString() : undefined,
    deliveredAt: ord.delivered_at ? new Date(ord.delivered_at).toISOString() : undefined,
    fulfillment_status: ord.fulfillment_status || 'pending_acceptance',
    last_courier_update: ord.last_courier_update,
    riskScore: ord.risk_score ? Number(ord.risk_score) : 0,
    isBlacklisted: Boolean(ord.is_blacklisted),
    statusHistory: parseJsonOrValue(ord.status_history) || [],
    tenantId: ord.tenant_id || tenantId,
    createdAt: ord.created_at ? new Date(ord.created_at).toISOString() : new Date().toISOString()
  };
}
