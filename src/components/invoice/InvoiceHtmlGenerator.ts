import { Order, StoreDatabase } from '../../types';
import { escapeHtml } from '../admin/docs/docTemplates';

export function generateInvoiceHtml(order: Order, db: StoreDatabase, primaryColor: string, primaryBank: any, resolveLocal: (val: any) => string): string {
  // Validate primaryColor as a valid hex or rgb color to prevent CSS injection
  const safePrimaryColor = (/^#[0-9a-fA-F]{3,8}$|^rgb\([0-9, ]+\)$/.test(primaryColor?.trim() || ''))
    ? primaryColor.trim()
    : '#047857';

  const safeBankName = escapeHtml(primaryBank?.bankName || 'Commercial Bank');
  const safeAccountNo = escapeHtml(primaryBank?.accountNo || '');
  const safeHolderName = escapeHtml(primaryBank?.holderName || '');

  const rawTitle = resolveLocal(db?.config?.title) || 'Storefront';
  const safeStoreTitle = escapeHtml(rawTitle);
  const safeStoreTagline = escapeHtml(resolveLocal(db?.config?.tagline) || 'Verified Direct Storefront');
  const titleParts = rawTitle.trim().split(/\s+/).filter(Boolean);
  const safeBrandInitials = escapeHtml(
    titleParts.length >= 2
      ? (titleParts[0][0] + titleParts[1][0]).toUpperCase()
      : rawTitle.substring(0, 2).toUpperCase() || 'ST'
  );
  const safeContactAddress = escapeHtml(db?.config?.contactAddress || 'Colombo, Sri Lanka');
  const safeContactPhone = escapeHtml(db?.config?.contactPhone || '+94 11 234 5678');
  const safeContactEmail = escapeHtml(db?.config?.contactEmail || 'support@storefront.lk');

  const safeOrderId = escapeHtml(order.id || '');
  const safeCustomerName = escapeHtml(order.customerName || 'Customer');
  const safeCustomerPhone = escapeHtml(order.customerPhone || '');
  const safeCustomerEmail = escapeHtml(order.customerEmail || '');
  const safeShippingAddress = escapeHtml(order.shippingAddress || '');
  const safePaymentMethod = escapeHtml(order.paymentMethod ? String(order.paymentMethod).replace(/_/g, ' ') : 'Standard');
  const safeDistrict = escapeHtml(order.district || '');
  const isPickup = safeDistrict === 'Store Pickup';

  const itemsHtml = (order.items || []).map(item => `
    <tr style="border-bottom: 1px solid #f1f5f9;">
      <td style="padding: 12px 8px; text-align: left; font-weight: 500; color: #1e293b;">
        ${escapeHtml(resolveLocal(item.name))}
        ${item.selectedVariantName ? `<br><span style="font-size: 10px; color: #64748b;">Option: ${escapeHtml(item.selectedVariantName)}</span>` : ''}
      </td>
      <td style="padding: 12px 8px; text-align: center; color: #475569;">${escapeHtml(item.quantity)}</td>
      <td style="padding: 12px 8px; text-align: right; font-family: monospace; color: #475569;">Rs. ${Number(item.price || 0).toLocaleString()}</td>
      <td style="padding: 12px 8px; text-align: right; font-family: monospace; font-weight: 600; color: #0f172a;">Rs. ${(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString()}</td>
    </tr>
  `).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invoice ${safeOrderId} - ${safeStoreTitle}</title>
  <style>
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      line-height: 1.5;
      background: #f8fafc;
      margin: 0;
      padding: 40px 20px;
    }
    .invoice-card {
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
      border: 1px solid #e2e8f0;
      overflow: hidden;
    }
    .accent-bar {
      height: 8px;
      background-color: ${safePrimaryColor};
    }
    .content {
      padding: 40px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 24px;
      margin-bottom: 24px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-logo {
      width: 36px;
      height: 36px;
      background-color: ${safePrimaryColor};
      color: #ffffff;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 16px;
    }
    .brand-title {
      font-size: 20px;
      font-weight: 800;
      margin: 0;
      color: #0f172a;
    }
    .brand-sub {
      font-size: 10px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin: 0;
      font-weight: 600;
    }
    .meta-title {
      font-size: 24px;
      font-weight: 900;
      margin: 0 0 8px 0;
      color: #0f172a;
      letter-spacing: -0.02em;
    }
    .meta-text {
      font-size: 13px;
      margin: 4px 0;
      color: #475569;
    }
    .details-grid {
      display: grid;
      grid-template-cols: 1fr 1fr;
      gap: 24px;
      background: #f8fafc;
      padding: 20px;
      border-radius: 12px;
      border: 1px solid #f1f5f9;
      margin-bottom: 32px;
    }
    .details-section h5 {
      font-size: 11px;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.05em;
      margin: 0 0 8px 0;
      font-weight: 700;
    }
    .details-section p {
      font-size: 13px;
      margin: 4px 0;
      color: #334155;
    }
    .details-section .name {
      font-weight: 700;
      color: #0f172a;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 32px;
    }
    .table th {
      background: #f8fafc;
      padding: 12px 8px;
      font-size: 11px;
      text-transform: uppercase;
      color: #64748b;
      font-weight: 700;
      border-bottom: 1px solid #e2e8f0;
    }
    .totals-container {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 32px;
    }
    .totals-box {
      width: 260px;
      font-size: 13px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      color: #64748b;
    }
    .totals-row.grand-total {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      border-top: 1px solid #f1f5f9;
      padding-top: 12px;
      margin-top: 8px;
    }
    .totals-row.grand-total span:last-child {
      color: ${safePrimaryColor};
      font-size: 20px;
    }
    .bank-box {
      background-color: #f0fdf4;
      border: 1px solid #dcfce7;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 24px;
    }
    .bank-title {
      font-size: 12px;
      font-weight: 800;
      color: #14532d;
      margin: 0 0 12px 0;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .bank-grid {
      display: grid;
      grid-template-cols: 1fr 1fr 1fr;
      gap: 16px;
      background: #ffffff;
      padding: 16px;
      border-radius: 8px;
      border: 1px solid #e8f5e9;
      margin-bottom: 12px;
    }
    .bank-col p:first-child {
      font-size: 10px;
      color: #94a3b8;
      text-transform: uppercase;
      margin: 0;
      font-weight: 700;
    }
    .bank-col p:last-child {
      font-size: 13px;
      font-weight: 700;
      color: #1e293b;
      margin: 4px 0 0 0;
    }
    .footer {
      text-align: center;
      font-size: 11px;
      color: #94a3b8;
      margin-top: 40px;
      border-top: 1px solid #f1f5f9;
      padding-top: 20px;
    }
    @media print {
      body {
        background: #ffffff;
        padding: 0;
      }
      .invoice-card {
        border: none;
        box-shadow: none;
      }
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div class="accent-bar"></div>
    <div class="content">
      <div class="header">
        <div>
          <div class="brand">
            <div class="brand-logo">${safeBrandInitials}</div>
            <div>
              <h3 class="brand-title">${safeStoreTitle}</h3>
              <p class="brand-sub">${safeStoreTagline}</p>
            </div>
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 16px; line-height: 1.4;">
            📍 ${safeContactAddress}<br>
            📞 ${safeContactPhone}<br>
            ✉️ ${safeContactEmail}
          </div>
        </div>
        <div style="text-align: right;">
          <h4 class="meta-title">INVOICE</h4>
          <p class="meta-text" style="font-family: monospace; font-weight: 700;">Invoice No: ${safeOrderId}</p>
          <p class="meta-text">Date: ${escapeHtml(new Date(order.createdAt || Date.now()).toLocaleDateString(undefined, { dateStyle: 'long' }))}</p>
          <p class="meta-text" style="margin-top: 8px;">
            <span style="font-size: 10px; font-weight: 700; padding: 4px 8px; border-radius: 99px; background-color: #fef3c7; color: #d97706; text-transform: uppercase;">
              ${order.paymentMethod === 'bank_transfer' ? 'Pending Verification' : 'On Delivery'}
            </span>
          </p>
        </div>
      </div>

      <div class="details-grid">
        <div class="details-section">
          <h5>Customer / Bill To</h5>
          <p class="name">${safeCustomerName}</p>
          <p>📞 ${safeCustomerPhone}</p>
          <p>✉️ ${safeCustomerEmail}</p>
        </div>
        <div class="details-section">
          <h5>Fulfillment & Delivery</h5>
          <p style="font-weight: 600;">${isPickup ? '🏪 Self Collection (Click & Collect)' : '🚚 Home Courier Dispatch'}</p>
          <p style="line-height: 1.4; color: #475569;">${safeShippingAddress}</p>
          <p style="font-size: 11px; color: #64748b; margin-top: 6px;">Payment Method: <strong style="text-transform: uppercase;">${safePaymentMethod}</strong></p>
          ${order.notes ? `<p style="font-size: 11px; color: #64748b; margin-top: 4px;">Notes: <em>${escapeHtml(order.notes)}</em></p>` : ''}
        </div>
      </div>

      <table class="table">
        <thead>
          <tr>
            <th style="text-align: left;">Product Name</th>
            <th style="text-align: center; width: 60px;">Qty</th>
            <th style="text-align: right; width: 120px;">Unit Price</th>
            <th style="text-align: right; width: 120px;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="totals-container">
        <div class="totals-box">
          <div class="totals-row">
            <span>Subtotal</span>
            <span>Rs. ${(Math.max(0, (order.total || 0) - (order.shippingFee || 0))).toLocaleString()}</span>
          </div>
          <div class="totals-row">
            <span>Shipping Fee</span>
            <span>${(order.shippingFee || 0) === 0 ? 'FREE' : `Rs. ${(order.shippingFee || 0).toLocaleString()}`}</span>
          </div>
          <div class="totals-row grand-total">
            <span>Grand Total</span>
            <span>Rs. ${(order.total || 0).toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div class="bank-box">
        <h5 class="bank-title">🏦 Bank Transfer Payment Reference</h5>
        <p style="font-size: 12px; color: #166534; margin: 0 0 12px 0;">If paying via Bank Transfer / Slip Deposit, please remit the Grand Total to the account below.</p>
        <div class="bank-grid">
          <div class="bank-col">
            <p>Bank Name</p>
            <p>${safeBankName}</p>
          </div>
          <div class="bank-col">
            <p>Account Number</p>
            <p style="font-family: monospace;">${safeAccountNo}</p>
          </div>
          <div class="bank-col">
            <p>Account Holder</p>
            <p>${safeHolderName}</p>
          </div>
        </div>
        <p style="font-size: 11px; color: #166534; margin: 8px 0 0 0; line-height: 1.4;">
          <strong>Slip Submission:</strong> Please email your payment confirmation slip to <strong>${safeContactEmail}</strong> referencing Invoice Number <strong>${safeOrderId}</strong>.
        </p>
      </div>

      <div class="footer">
        <p>Thank you for shopping with ${safeStoreTitle}!</p>
        <p style="font-size: 9px; color: #cbd5e1; margin-top: 10px;">Generated automatically on ${escapeHtml(new Date().toLocaleString())}</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}
