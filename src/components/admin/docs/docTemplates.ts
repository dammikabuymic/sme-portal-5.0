import { Order } from '../../../types';

/**
 * Escapes untrusted text for HTML context to prevent stored XSS vulnerabilities.
 */
export function escapeHtml(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/`/g, '&#x60;')
    .replace(/\//g, '&#x2F;')
    .replace(/\bon([a-z]+)=/gi, 'data-attr-$1=');
}

/**
 * Validates and sanitizes URLs, allowing only safe HTTP/HTTPS/mailto/tel schemes.
 * Rejects javascript:, data:, vbscript:, and relative malicious vectors.
 */
export function sanitizeUrl(rawUrl: unknown): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim().replace(/[\x00-\x1f\x7f]/g, '');
  if (/^(?:https?|mailto|tel):/i.test(trimmed)) {
    const protocolMatch = trimmed.match(/^([^:]+):/);
    if (protocolMatch) {
      const scheme = protocolMatch[1].toLowerCase().replace(/[^a-z]/g, '');
      if (scheme === 'http' || scheme === 'https' || scheme === 'mailto' || scheme === 'tel') {
        return escapeHtml(trimmed);
      }
    }
  }
  return '';
}

export function generateDocumentHtml(
  type: 'invoice' | 'packing_list' | 'delivery_note',
  order: Order,
  businessName: string,
  phone: string,
  email: string,
  resolveLocal: (val: any) => string,
  tagline?: string
): string {
  const safeBusinessName = escapeHtml(businessName || 'Storefront');
  const safeTagline = escapeHtml(tagline || 'Official Order Invoice & Statement');
  const safePhone = escapeHtml(phone || '');
  const safeEmail = escapeHtml(email || '');
  const safeOrderId = escapeHtml(order.id || '');
  const safeCustomerName = escapeHtml(order.customerName || 'Customer');
  const safeCustomerPhone = escapeHtml(order.customerPhone || '');
  const safeShippingAddress = escapeHtml(order.shippingAddress || '');
  const safeDistrict = escapeHtml(order.district || 'General');
  const safeDate = escapeHtml(order.createdAt ? new Date(order.createdAt).toLocaleDateString() : new Date().toLocaleDateString());
  const safeCourier = escapeHtml(order.courier || 'Unassigned');
  const safeTrackingNumber = escapeHtml(order.trackingNumber || 'Unassigned');
  const safePaymentMode = escapeHtml(
    order.paymentMethod === 'cod'
      ? 'Cash on Delivery (COD)'
      : order.paymentMethod === 'bank_transfer'
      ? 'Bank Transfer Pre-paid'
      : (order.paymentMethod ? String(order.paymentMethod).replace(/_/g, ' ') : 'Standard Payment')
  );

  if (type === 'invoice') {
    return `
      <div style="font-family: sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; border: 1px solid #e2e8f0; border-radius: 12px;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #047857; padding-bottom: 20px; margin-bottom: 20px;">
          <div>
            <h1 style="color: #047857; margin: 0; font-size: 28px; font-weight: 900;">${safeBusinessName}</h1>
            <p style="margin: 4px 0 0; font-size: 12px; color: #64748b;">${safeTagline}</p>
          </div>
          <div style="text-align: right;">
            <h2 style="margin: 0; font-size: 20px; color: #475569;">INVOICE</h2>
            <p style="margin: 4px 0 0; font-size: 12px; font-family: monospace; color: #047857;">ID: ${safeOrderId}</p>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; font-size: 13px;">
          <div>
            <h3 style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; font-weight: 800; color: #64748b;">Sender Info</h3>
            <p style="margin: 2px 0; font-weight: bold;">${safeBusinessName}</p>
            <p style="margin: 2px 0;">Phone: ${safePhone}</p>
            <p style="margin: 2px 0;">Email: ${safeEmail}</p>
          </div>
          <div>
            <h3 style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; font-weight: 800; color: #64748b;">Billing & Shipping</h3>
            <p style="margin: 2px 0; font-weight: bold;">Customer: ${safeCustomerName}</p>
            <p style="margin: 2px 0;">Phone: ${safeCustomerPhone}</p>
            <p style="margin: 2px 0;">Address: ${safeShippingAddress}</p>
            <p style="margin: 2px 0;">District: ${safeDistrict}</p>
            <p style="margin: 2px 0;">Date: ${safeDate}</p>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 30px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0; text-align: left;">
              <th style="padding: 10px;">Item Description</th>
              <th style="padding: 10px; text-align: center;">Qty</th>
              <th style="padding: 10px; text-align: right;">Unit Price</th>
              <th style="padding: 10px; text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${(order.items || []).map(item => `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 10px; font-weight: bold;">
                  ${escapeHtml(resolveLocal(item.name))}
                  ${(item as any).selectedVariantName ? `<div style="font-size: 11px; font-weight: normal; color: #64748b;">Option: ${escapeHtml((item as any).selectedVariantName)}</div>` : ''}
                </td>
                <td style="padding: 10px; text-align: center; font-family: monospace;">${escapeHtml(item.quantity)}</td>
                <td style="padding: 10px; text-align: right; font-family: monospace;">Rs. ${Number(item.price || 0).toLocaleString()}</td>
                <td style="padding: 10px; text-align: right; font-family: monospace; font-weight: bold;">Rs. ${(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="margin-left: auto; width: 300px; font-size: 13px; border-top: 2px solid #f1f5f9; padding-top: 10px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
            <span>Subtotal:</span>
            <span style="font-family: monospace;">Rs. ${Math.max(0, (order.total || 0) - (order.shippingFee || 0)).toLocaleString()}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
            <span>Courier Delivery Fee:</span>
            <span style="font-family: monospace;">Rs. ${Number(order.shippingFee || 0).toLocaleString()}</span>
          </div>
          <div style="display: flex; justify-content: space-between; border-top: 2px solid #047857; padding-top: 8px; font-size: 15px; font-weight: bold;">
            <span style="color: #047857;">Grand Total:</span>
            <span style="font-family: monospace; color: #047857;">Rs. ${Number(order.total || 0).toLocaleString()}</span>
          </div>
        </div>

        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px dashed #cbd5e1; font-size: 11px; text-align: center; color: #64748b;">
          <p>Thank you for choosing ${safeBusinessName}!</p>
          <p>Payment Mode: ${safePaymentMode}</p>
        </div>
      </div>
    `;
  } else if (type === 'packing_list') {
    return `
      <div style="font-family: sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; border: 1px solid #e2e8f0; border-radius: 12px;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #4f46e5; padding-bottom: 20px; margin-bottom: 20px;">
          <div>
            <h1 style="color: #4f46e5; margin: 0; font-size: 26px; font-weight: 900;">${safeBusinessName}</h1>
            <p style="margin: 4px 0 0; font-size: 12px; color: #64748b;">Warehouse & Inventory Packing Order</p>
          </div>
          <div style="text-align: right;">
            <h2 style="margin: 0; font-size: 18px; color: #475569;">PACKING CHECKLIST</h2>
            <p style="margin: 4px 0 0; font-size: 12px; font-family: monospace; color: #4f46e5;">ID: ${safeOrderId}</p>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; font-size: 12px; margin-bottom: 25px; line-height: 1.6;">
          <strong>Target Courier:</strong> ${safeCourier} <br>
          <strong>Tracking No:</strong> ${safeTrackingNumber} <br>
          <strong>Consignee Address:</strong> ${safeCustomerName} - ${safeShippingAddress} (${safeCustomerPhone})
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 30px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 2px solid #cbd5e1; text-align: left;">
              <th style="padding: 10px; width: 40px; text-align: center;">[ ✓ ]</th>
              <th style="padding: 10px;">Item Sku / Name</th>
              <th style="padding: 10px; text-align: center;">Target Quantity</th>
              <th style="padding: 10px; text-align: right;">Verified Stock</th>
            </tr>
          </thead>
          <tbody>
            ${(order.items || []).map(item => `
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 14px 10px; text-align: center; font-size: 16px; color: #94a3b8;">☐</td>
                <td style="padding: 14px 10px;">
                  <div style="font-weight: bold;">${escapeHtml(resolveLocal(item.name))}</div>
                  ${(item as any).selectedVariantName ? `<div style="font-size: 11px; color: #475569;">Option: ${escapeHtml((item as any).selectedVariantName)}</div>` : ''}
                  <div style="font-size: 10px; color: #64748b; font-family: monospace; margin-top: 2px;">SKU: ${escapeHtml(item.sku || 'N/A')}</div>
                </td>
                <td style="padding: 14px 10px; text-align: center; font-family: monospace; font-weight: font-bold; font-size: 14px; color: #4f46e5;">x ${escapeHtml(item.quantity)}</td>
                <td style="padding: 14px 10px; text-align: right; color: #64748b; font-size: 11px;">[ ______ Units ]</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; border-top: 2px solid #e2e8f0; padding-top: 20px; font-size: 12px; margin-top: 40px;">
          <div>
            <p style="margin: 0; font-weight: bold; color: #475569;">Packer Signature:</p>
            <div style="height: 40px; border-bottom: 1px border-slate-300; margin-top: 10px;"></div>
          </div>
          <div>
            <p style="margin: 0; font-weight: bold; color: #475569;">QC Inspector Sign:</p>
            <div style="height: 40px; border-bottom: 1px border-slate-300; margin-top: 10px;"></div>
          </div>
        </div>
      </div>
    `;
  } else {
    return `
      <div style="font-family: sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: white; border: 1px solid #e2e8f0; border-radius: 12px;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #ea580c; padding-bottom: 20px; margin-bottom: 20px;">
          <div>
            <h1 style="color: #ea580c; margin: 0; font-size: 26px; font-weight: 900;">${safeBusinessName}</h1>
            <p style="margin: 4px 0 0; font-size: 12px; color: #64748b;">Courier Express Logistics Note</p>
          </div>
          <div style="text-align: right;">
            <h2 style="margin: 0; font-size: 18px; color: #475569;">DELIVERY NOTE</h2>
            <p style="margin: 4px 0 0; font-size: 12px; font-family: monospace; color: #ea580c;">ID: ${safeOrderId}</p>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background: #fff7ed; border: 1px solid #ffedd5; padding: 18px; border-radius: 10px; font-size: 13px; margin-bottom: 25px;">
          <div>
            <h3 style="margin: 0 0 6px; font-size: 11px; text-transform: uppercase; color: #ea580c; font-weight: bold;">Courier Logistics Details</h3>
            <p style="margin: 3px 0;"><strong>Carrier:</strong> ${safeCourier}</p>
            <p style="margin: 3px 0;"><strong>Waybill / Tracking:</strong> ${safeTrackingNumber}</p>
            <p style="margin: 3px 0;"><strong>Dispatch Date:</strong> ${safeDate}</p>
          </div>
          <div>
            <h3 style="margin: 0 0 6px; font-size: 11px; text-transform: uppercase; color: #ea580c; font-weight: bold;">Receiver Consignee</h3>
            <p style="margin: 3px 0; font-weight: bold;">${safeCustomerName}</p>
            <p style="margin: 3px 0;">${safeShippingAddress}</p>
            <p style="margin: 3px 0;">Phone: ${safeCustomerPhone}</p>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 30px;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 2px solid #cbd5e1; text-align: left;">
              <th style="padding: 10px;">Enclosed Parcel Description</th>
              <th style="padding: 10px; text-align: center;">Qty Enclosed</th>
              <th style="padding: 10px; text-align: right;">Condition</th>
            </tr>
          </thead>
          <tbody>
            ${(order.items || []).map(item => `
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 12px 10px; font-weight: bold;">
                  ${escapeHtml(resolveLocal(item.name))}
                  ${(item as any).selectedVariantName ? `<div style="font-size: 11px; font-weight: normal; color: #ea580c;">Option: ${escapeHtml((item as any).selectedVariantName)}</div>` : ''}
                </td>
                <td style="padding: 12px 10px; text-align: center; font-family: monospace; font-weight: bold; font-size: 14px;">x ${escapeHtml(item.quantity)}</td>
                <td style="padding: 12px 10px; text-align: right; color: #16a34a; font-size: 11px; font-weight: bold;">[ Sealed Quality Assured ]</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="background: #f8fafc; border: 1px border-slate-300; border-radius: 8px; padding: 20px; margin-top: 40px;">
          <p style="margin: 0 0 10px; font-size: 12px; font-weight: bold; color: #334155;">Customer Acknowledgement & Receipt Confirmation:</p>
          <p style="margin: 0 0 20px; font-size: 11px; color: #64748b;">I hereby confirm receipt of the above mentioned sealed parcel in good order and condition.</p>
          
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; font-size: 11px; color: #475569;">
            <div>
              <p style="margin: 0;">Receiver Signature: _______________________</p>
            </div>
            <div>
              <p style="margin: 0;">NIC No / Date: _______________________</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}
