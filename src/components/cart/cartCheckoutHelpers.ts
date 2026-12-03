import { StorefrontCartProps } from './types';

export function populateCustomerCartFields(customer: any, props: StorefrontCartProps) {
  const fn = customer.firstName || (customer.name ? customer.name.split(' ')[0] : '');
  const sn = customer.surname || (customer.name && customer.name.includes(' ') ? customer.name.split(' ').slice(1).join(' ') : '');
  if (!props.custName && customer.name) props.setCustName(customer.name);
  if (!props.custFirstName && fn && props.setCustFirstName) props.setCustFirstName(fn);
  if (!props.custSurname && sn && props.setCustSurname) props.setCustSurname(sn);
  if (!props.custEmail && customer.email) props.setCustEmail(customer.email);
  if (!props.custPhone && customer.phone) props.setCustPhone(customer.phone);
  if (!props.addrHomeNo && customer.addrHomeNo && props.setAddrHomeNo) props.setAddrHomeNo(customer.addrHomeNo);
  if (!props.addrStreet && customer.addrStreet && props.setAddrStreet) props.setAddrStreet(customer.addrStreet);
  if (!props.addrLine1 && customer.addrLine1 && props.setAddrLine1) props.setAddrLine1(customer.addrLine1);
  if (!props.addrLine2 && customer.addrLine2 && props.setAddrLine2) props.setAddrLine2(customer.addrLine2);
  if (!props.postalCode && customer.postalCode && props.setPostalCode) props.setPostalCode(customer.postalCode);
  if (!props.custAddress && customer.address) props.setCustAddress(customer.address);
}

export function buildWhatsAppOrderLink(
  props: StorefrontCartProps,
  shippingEnabled: boolean,
  grandTotal: number
): string {
  const rawTitle = props.db?.config?.title;
  const fallbackTitle = typeof rawTitle === 'string' ? rawTitle : (rawTitle?.en || rawTitle?.si || rawTitle?.ta || '');
  const storeName = (props.renderLocal ? props.renderLocal(rawTitle) : fallbackTitle) || 'Storefront';
  const phoneCandidate = props.db?.config?.contactPhone || '94770000000';
  const cleanPhone = phoneCandidate.replace(/[^0-9]/g, '') || '94770000000';
  const itemsText = props.cart
    .map(i => `• ${i.name} (${i.selectedVariantName || 'Standard'}) x ${i.quantity} = LKR ${((i.unitPrice || i.price || 0) * i.quantity).toLocaleString()}`)
    .join('\n');
  const msgAction = shippingEnabled ? 'confirm availability and delivery dispatch!' : 'confirm availability and reservation schedule!';
  const msg = `Hi ${storeName}, I would like to place an Express 1-Click ${shippingEnabled ? 'Order' : 'Reservation'}:\n\n${itemsText}\n\nEstimated Total: LKR ${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}\n\nPlease ${msgAction}`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}
