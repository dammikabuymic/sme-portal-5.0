import { Config, Product, ProductVariant } from '../types';
import { isProductPricesVisible } from './industry/storefrontModeHelper';

export type LocalizerFn = (val: any) => string;

const defaultRenderLocal: LocalizerFn = (val: any): string => {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object') {
    return String(val.en || val.si || val.ta || '').trim();
  }
  return String(val).trim();
};

/**
 * Checks whether storefront deep-link WhatsApp inquiry buttons are enabled.
 * Enabled and visible by default unless explicitly set to false in Admin Settings.
 */
export function isWhatsAppInquiriesEnabled(config?: Partial<Config> | null): boolean {
  return config?.enableWhatsAppInquiries !== false;
}

/**
 * Extracts and normalizes the merchant WhatsApp number from StoreConfig.
 * Supports raw phone strings, Sri Lankan leading-zero local numbers (07XXXXXXXX -> 947XXXXXXXX),
 * or existing https://wa.me/<digits> URLs.
 */
export function resolveMerchantWhatsAppPhone(config?: Partial<Config> | null): string {
  const candidates = [
    config?.socialWhatsapp,
    config?.socialProfiles?.whatsapp?.url,
    config?.contactPhone,
    (config as any)?.phone
  ];

  for (const rawCandidate of candidates) {
    if (typeof rawCandidate !== 'string') continue;
    const trimmed = rawCandidate.trim();
    if (!trimmed) continue;

    let digits = trimmed.replace(/[^\d]/g, '');
    if (digits.length === 10 && digits.startsWith('0')) {
      digits = `94${digits.slice(1)}`;
    }
    if (digits.length >= 7) {
      return digits;
    }
  }

  return '';
}

export function buildWhatsAppDeepLinkUrl(message: string, config?: Partial<Config> | null): string {
  const cleanPhone = resolveMerchantWhatsAppPhone(config);
  const encodedText = encodeURIComponent(message.trim());
  if (cleanPhone) {
    return `https://wa.me/${cleanPhone}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

function getCurrentPageReferenceUrl(productId?: string): string {
  if (typeof window === 'undefined' || !window.location) return '';
  try {
    const url = new URL(window.location.href);
    if (productId) {
      url.searchParams.set('product', productId);
    }
    return url.toString();
  } catch {
    return '';
  }
}

function formatSpecsSnippet(
  product: Product,
  variant: ProductVariant | null | undefined,
  renderLocal: LocalizerFn
): string {
  const parts: string[] = [];

  if (variant?.specifications && typeof variant.specifications === 'object') {
    const entries = Object.entries(variant.specifications)
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${v}`);
    if (entries.length > 0) parts.push(entries.join(', '));
  }

  if (variant?.attributes && typeof variant.attributes === 'object') {
    const entries = Object.entries(variant.attributes)
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${v}`);
    if (entries.length > 0) parts.push(entries.join(', '));
  }

  if (parts.length === 0 && product.attributes) {
    const attrText = renderLocal(product.attributes).replace(/\|/g, ' · ').trim();
    if (attrText) parts.push(attrText);
  }

  return parts.join(' | ').slice(0, 180);
}

export interface ProductInquiryWhatsAppOptions {
  config?: Partial<Config> | null;
  product: Product;
  categoryName?: string;
  variant?: ProductVariant | null;
  quantity?: number;
  customNote?: string;
  renderLocal?: LocalizerFn;
  pageUrl?: string;
}

export function buildProductInquiryWhatsAppMessage({
  config,
  product,
  categoryName,
  variant,
  quantity,
  customNote,
  renderLocal = defaultRenderLocal,
  pageUrl
}: ProductInquiryWhatsAppOptions): string {
  const storeTitle = renderLocal(config?.title) || config?.storeName || config?.businessName || 'Storefront';
  const showPrices = isProductPricesVisible(config as any);
  const workflowType = config?.workflowType;
  const isServiceOrQuote = !showPrices || workflowType === 'quote' || workflowType === 'booking';

  const productName = renderLocal(product.name) || product.sku || product.id;
  const activeSku = variant?.sku || product.sku || product.id;
  const activePrice = variant?.price !== undefined
    ? variant.price
    : (product.discountPrice || product.price || 0);
  const activeStock = variant?.stock !== undefined ? variant.stock : product.stock;

  const lines: string[] = [
    `*${isServiceOrQuote ? 'Service / Solution Inquiry' : 'Product Inquiry'} — ${storeTitle}*`,
    `Item: ${productName}`
  ];

  if (activeSku) {
    lines.push(`SKU / Ref: ${activeSku}${product.customId ? ` (ID: ${product.customId})` : ''}`);
  }
  if (categoryName) {
    lines.push(`Category: ${categoryName}`);
  }
  if (variant?.name) {
    lines.push(`Option / Variant: ${variant.name}`);
  }
  if (quantity && quantity > 1) {
    lines.push(`Quantity Requested: ${quantity}`);
  }

  if (showPrices && activePrice > 0) {
    lines.push(`Listed Price: Rs. ${Number(activePrice).toLocaleString()}`);
  } else {
    lines.push('Pricing: Quotation / Qualification Required');
  }

  if (typeof activeStock === 'number') {
    lines.push(`Availability: ${activeStock > 0 ? `In Stock (${activeStock})` : 'Currently Out of Stock / On Request'}`);
  }

  const specs = formatSpecsSnippet(product, variant, renderLocal);
  if (specs) {
    lines.push(`Specifications: ${specs}`);
  }

  const desc = renderLocal(product.description);
  if (desc) {
    const cleanDesc = desc.replace(/\s+/g, ' ').trim();
    lines.push(`Details: ${cleanDesc.length > 160 ? `${cleanDesc.slice(0, 157)}...` : cleanDesc}`);
  }

  const refUrl = pageUrl !== undefined ? pageUrl : getCurrentPageReferenceUrl(product.id);
  if (refUrl) {
    lines.push(`Reference Link: ${refUrl}`);
  }

  const trimmedNote = (customNote || '').trim();
  if (trimmedNote) {
    lines.push(`Inquiry Message: ${trimmedNote}`);
  } else {
    lines.push('Inquiry Message: Please share more information, availability, and next steps for this item.');
  }

  return lines.join('\n');
}

export function buildProductInquiryWhatsAppUrl(options: ProductInquiryWhatsAppOptions): string {
  const message = buildProductInquiryWhatsAppMessage(options);
  return buildWhatsAppDeepLinkUrl(message, options.config);
}

export interface GeneralInquiryWhatsAppOptions {
  config?: Partial<Config> | null;
  inquiryType?: string;
  topic?: string;
  subject?: string;
  message?: string;
  customerName?: string;
  customerEmail?: string;
  categoryName?: string;
  additionalDetails?: string;
  renderLocal?: LocalizerFn;
  pageUrl?: string;
}

export function buildGeneralInquiryWhatsAppMessage({
  config,
  inquiryType = 'Customer Inquiry',
  topic,
  subject,
  message,
  customerName,
  customerEmail,
  categoryName,
  additionalDetails,
  renderLocal = defaultRenderLocal,
  pageUrl
}: GeneralInquiryWhatsAppOptions): string {
  const storeTitle = renderLocal(config?.title) || config?.storeName || config?.businessName || 'Storefront';
  const lines: string[] = [`*${inquiryType} — ${storeTitle}*`];

  if (topic) lines.push(`Topic / Section: ${topic}`);
  if (categoryName) lines.push(`Department / Category: ${categoryName}`);
  if (subject && subject.trim()) lines.push(`Subject: ${subject.trim()}`);
  if (customerName && customerName.trim()) lines.push(`Customer Name: ${customerName.trim()}`);
  if (customerEmail && customerEmail.trim()) lines.push(`Customer Email: ${customerEmail.trim()}`);
  if (additionalDetails && additionalDetails.trim()) {
    const cleanExtra = additionalDetails.replace(/\s+/g, ' ').trim();
    lines.push(`Attached Content: ${cleanExtra.length > 240 ? `${cleanExtra.slice(0, 237)}...` : cleanExtra}`);
  }

  const refUrl = pageUrl !== undefined ? pageUrl : getCurrentPageReferenceUrl();
  if (refUrl) {
    lines.push(`Page Link: ${refUrl}`);
  }

  if (message && message.trim()) {
    lines.push(`Inquiry Message: ${message.trim()}`);
  } else {
    lines.push('Inquiry Message: Hello, I would like to request additional information about your products/services.');
  }

  return lines.join('\n');
}

export function buildGeneralInquiryWhatsAppUrl(options: GeneralInquiryWhatsAppOptions): string {
  const message = buildGeneralInquiryWhatsAppMessage(options);
  return buildWhatsAppDeepLinkUrl(message, options.config);
}
