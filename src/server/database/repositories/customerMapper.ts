import { CustomerEntity } from './customerRepository';
import {
  extractCustomerStructuredAddress,
  extractNormalizedPhone,
  parseAndFormatPhone
} from '../../../utils/customerFormatters';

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

export function mapRowToCustomerEntity(cust: any, tenantId: string = 'default-tenant'): CustomerEntity {
  const parsedPhone = parseAndFormatPhone(cust.phone);
  const cleanPhone = parsedPhone.isJson ? (parsedPhone.mobile || extractNormalizedPhone(cust.phone)) : (cust.phone || '');
  const structuredAddr = extractCustomerStructuredAddress({
    address: cust.address,
    addrHomeNo: cust.addr_home_no || '',
    addrStreet: cust.addr_street || '',
    addrLine1: cust.addr_line1 || '',
    addrLine2: cust.addr_line2 || '',
    postalCode: cust.postal_code || ''
  });

  return {
    id: cust.id,
    name: cust.name,
    firstName: cust.first_name || (cust.name ? cust.name.split(' ')[0] : ''),
    surname: cust.surname || (cust.name ? cust.name.split(' ').slice(1).join(' ') : ''),
    email: cust.email,
    phone: cleanPhone,
    address: structuredAddr.displayAddress || '',
    addrHomeNo: structuredAddr.homeNo,
    addrStreet: structuredAddr.street,
    addrLine1: structuredAddr.line1,
    addrLine2: structuredAddr.line2,
    postalCode: structuredAddr.postalCode,
    wishlist: parseJsonOrValue(cust.wishlist) || [],
    riskScore: cust.risk_score ? Number(cust.risk_score) : 0,
    isBlacklisted: Boolean(cust.is_blacklisted),
    mobileLocked: cust.mobile_locked !== undefined && cust.mobile_locked !== null ? Boolean(cust.mobile_locked) : Boolean(cust.phone && String(cust.phone).trim()),
    mobileChangeStatus: (cust.mobile_change_status || 'none') as 'none' | 'pending' | 'approved' | 'rejected',
    requestedPhone: cust.requested_phone || undefined,
    mobileChangeReason: cust.mobile_change_reason || undefined,
    mobileChangeRequestedAt: cust.mobile_change_requested_at ? new Date(cust.mobile_change_requested_at).toISOString() : undefined,
    mobileChangeReviewedBy: cust.mobile_change_reviewed_by || undefined,
    mobileChangeReviewedAt: cust.mobile_change_reviewed_at ? new Date(cust.mobile_change_reviewed_at).toISOString() : undefined,
    tenantId: cust.tenant_id || tenantId,
    createdAt: cust.created_at ? new Date(cust.created_at).toISOString() : new Date().toISOString()
  };
}
