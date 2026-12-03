import { getCachedDb, isUseNeon, getNeonSql } from '../kernel';
import { isProductionEnvironment } from '../core/environment';
import { CatalogRepository } from '../database/repositories/catalogRepository';
import { ConfigurationRepository } from '../database/repositories/configurationRepository';
import { CheckoutItemInput, CalculatedCheckoutItem, CheckoutCalculationResult } from './checkoutTypes';
import { generateOrderId } from '../../utils/idGenerator';
import { isShippingLogisticsEnabled } from '../../utils/industry/storefrontModeHelper';

function calculateDiscountFromCoupon(subtotal: number, coupon: any): number {
  if (!coupon || coupon.isActive === false) return 0;
  const now = new Date();
  const start = coupon.validFrom || coupon.startDate;
  const end = coupon.validUntil || coupon.endDate || coupon.expiresAt;
  if (start && new Date(start) > now) return 0;
  if (end && new Date(end) < now) return 0;

  const minSpend = Number(coupon.minCartValue ?? coupon.minimumOrderAmount ?? coupon.minOrderValue ?? 0);
  if (minSpend > 0 && subtotal < minSpend) return 0;

  const val = Number(coupon.discountValue || 0);
  if (val <= 0) return 0;

  if (coupon.discountType === 'percentage') {
    let disc = Math.round((subtotal * val) / 100);
    const maxDisc = Number(coupon.maxDiscount ?? coupon.maxDiscountValue ?? 0);
    if (maxDisc > 0 && disc > maxDisc) {
      disc = maxDisc;
    }
    return Math.min(disc, subtotal);
  }

  return Math.min(val, subtotal);
}

export class OrderCalculator {
  /**
   * Authoritative calculation querying relational PostgreSQL database.
   * Final prices and availability are authoritative from database records.
   */
  static async calculateOrderTotalsAuthoritative(
    itemsInput: CheckoutItemInput[],
    destinationDistrict: string,
    couponCode?: string,
    tenantId: string = 'default-tenant',
    options: { fulfillmentType?: string; disableShipping?: boolean } = {}
  ): Promise<CheckoutCalculationResult> {
    const isProd = isProductionEnvironment();
    let subtotal = 0;
    let totalWeight = 0;
    const calculatedItems: CalculatedCheckoutItem[] = [];

    for (const input of itemsInput) {
      if (!input.productId) {
        throw new Error('INVALID_PRODUCT_ID: Product ID is required.');
      }
      if (input.quantity <= 0) {
        throw new Error(`INVALID_QUANTITY: Quantity for product '${input.productId}' must be greater than 0.`);
      }

      // Query authoritatively from PostgreSQL catalog repository
      let product: any = null;
      try {
        product = await CatalogRepository.getProductById(input.productId, tenantId);
      } catch (err: any) {
        if (isProd) {
          throw new Error('FAIL_CLOSED: Authoritative catalog state is unavailable in production: ' + err.message);
        }
      }

      if (!product) {
        if (isProd || (isUseNeon() && getNeonSql())) {
          throw new Error(`PRODUCT_NOT_FOUND: Product '${input.productId}' does not exist or is inactive in authoritative catalog.`);
        }
        // Non-Neon test/local fallback from committed state
        const db = getCachedDb();
        const fallbackList: any[] = (db?.products || []) as any[];
        product = fallbackList.find((p: any) => p.id === input.productId);
      }

      if (!product) {
        throw new Error(`PRODUCT_NOT_FOUND: Product '${input.productId}' does not exist.`);
      }

      // Check if item specifies a variant
      const requestedVariantSku = input.variantSku || input.selectedVariantSku;
      let matchedVariant: any = null;

      if (requestedVariantSku && Array.isArray(product.variants) && product.variants.length > 0) {
        matchedVariant = product.variants.find(
          (v: any) => v.sku === requestedVariantSku || v.id === requestedVariantSku
        );
        if (!matchedVariant) {
          throw new Error(`VARIANT_NOT_FOUND: Variant with SKU '${requestedVariantSku}' does not exist for product '${input.productId}'.`);
        }
      }

      // Stock availability check (check variant stock if variant chosen, else product stock)
      const availableStock = matchedVariant && typeof matchedVariant.stock === 'number'
        ? matchedVariant.stock
        : (typeof product.stock === 'number' ? product.stock : 999);

      if (availableStock < input.quantity) {
        const itemLabel = matchedVariant ? `${product.name?.en || product.name} (${matchedVariant.name})` : (product.name?.en || product.name || input.productId);
        throw new Error(`OUT_OF_STOCK: Insufficient stock for '${itemLabel}'. Available: ${availableStock}, requested: ${input.quantity}.`);
      }

      // Authoritative price directly from database / variant record
      const unitPrice = matchedVariant && matchedVariant.price !== undefined
        ? Number(matchedVariant.price)
        : Number(product.discountPrice !== undefined ? product.discountPrice : product.price);
      const lineTotal = unitPrice * input.quantity;
      subtotal += lineTotal;

      const itemWeight = (product.weight || 0.2) * input.quantity;
      totalWeight += itemWeight;

      const baseTitle = typeof product.name === 'string' ? product.name : (product.name?.en || 'Product');
      const itemTitle = matchedVariant ? `${baseTitle} (${matchedVariant.name})` : baseTitle;

      calculatedItems.push({
        productId: product.id,
        sku: matchedVariant ? matchedVariant.sku : (product.sku || product.id),
        variantSku: matchedVariant ? matchedVariant.sku : undefined,
        variantName: matchedVariant ? matchedVariant.name : undefined,
        title: itemTitle,
        unitPriceLkr: unitPrice,
        quantity: input.quantity,
        lineTotalLkr: lineTotal,
        weightKg: Number(itemWeight.toFixed(2))
      });
    }

    // Shipping Fee Calculation (skip when shipping logistics disabled or pickup/service/experience fulfillment)
    let shippingDisabled = Boolean(options.disableShipping);
    const fulfillment = String(options.fulfillmentType || '').toLowerCase().trim();
    if (['pickup', 'facility', 'onsite', 'experience', 'service', 'reservation'].includes(fulfillment)) {
      shippingDisabled = true;
    }
    if (!shippingDisabled) {
      try {
        const storeConfig = await ConfigurationRepository.getConfig(tenantId);
        if (storeConfig && !isShippingLogisticsEnabled(storeConfig)) {
          shippingDisabled = true;
        }
      } catch {}
    }

    let shippingFee = 0;
    if (!shippingDisabled) {
      const isWesternProvince = ['colombo', 'gampaha', 'kalutara'].includes(destinationDistrict.toLowerCase().trim());
      shippingFee = isWesternProvince ? 350 : 500;
      if (totalWeight > 2) {
        shippingFee += Math.ceil(totalWeight - 2) * 100;
      }
    }

    // Coupon Discount Calculation from Authoritative Database
    let discount = 0;
    if (couponCode && couponCode.trim()) {
      const cleanCode = couponCode.trim().toUpperCase();
      let matchedCoupon: any = null;
      const neonSql = getNeonSql();
      if (isUseNeon() && neonSql) {
        try {
          const rows = await neonSql`
            SELECT code, discount_type, discount_value, minimum_order_amount, min_cart_value, max_discount, start_date, end_date, valid_from, valid_until, is_active
            FROM coupons
            WHERE UPPER(code) = ${cleanCode}
              AND (tenant_id = ${tenantId} OR tenant_id = 'default-tenant')
              AND is_active = true
            LIMIT 1;
          `;
          if (rows && rows.length > 0) {
            const r = rows[0];
            matchedCoupon = {
              code: r.code,
              discountType: r.discount_type,
              discountValue: Number(r.discount_value),
              minimumOrderAmount: r.minimum_order_amount ? Number(r.minimum_order_amount) : undefined,
              minCartValue: r.min_cart_value ? Number(r.min_cart_value) : undefined,
              maxDiscount: r.max_discount ? Number(r.max_discount) : undefined,
              startDate: r.start_date,
              endDate: r.end_date,
              validFrom: r.valid_from,
              validUntil: r.valid_until,
              isActive: Boolean(r.is_active)
            };
          }
        } catch (err: any) {
          if (isProd) {
            throw new Error('FAIL_CLOSED: Authoritative coupon verification failed: ' + err.message);
          }
        }
      } else if (!isProd) {
        const db = getCachedDb();
        matchedCoupon = (db?.coupons || []).find((cp: any) => cp.code?.trim().toUpperCase() === cleanCode);
      }
      discount = calculateDiscountFromCoupon(subtotal, matchedCoupon);
    }

    const totalAmount = Math.max(0, subtotal + shippingFee - discount);

    return {
      orderId: generateOrderId(),
      tenantId,
      items: calculatedItems,
      subtotalLkr: subtotal,
      shippingFeeLkr: shippingFee,
      discountLkr: discount,
      totalAmountLkr: totalAmount,
      currency: 'LKR',
      totalWeightKg: Number(totalWeight.toFixed(2))
    };
  }

  /**
   * Recalculates authoritative totals from product catalog data.
   * Client-submitted amounts are NEVER trusted.
   */
  static calculateOrderTotals(
    itemsInput: CheckoutItemInput[],
    destinationDistrict: string,
    couponCode?: string,
    options: { fulfillmentType?: string; disableShipping?: boolean } = {}
  ): CheckoutCalculationResult {
    const isProd = isProductionEnvironment();
    const db = getCachedDb();
    if (isProd && !db) {
      throw new Error('FAIL_CLOSED: Authoritative catalog state is unavailable in production.');
    }
    const productsList: any[] = (db?.products || []) as any[];
    const productsMap = new Map<string, any>(productsList.map((p: any) => [p.id, p]));

    let subtotal = 0;
    let totalWeight = 0;
    const calculatedItems: CalculatedCheckoutItem[] = [];

    for (const input of itemsInput) {
      let product = productsMap.get(input.productId);
      if (!product) {
        throw new Error(`PRODUCT_NOT_FOUND: Product '${input.productId}' does not exist.`);
      }

      if (input.quantity <= 0) {
        throw new Error(`INVALID_QUANTITY: Quantity for product '${input.productId}' must be greater than 0.`);
      }

      // Check if item specifies a variant
      const requestedVariantSku = input.variantSku || input.selectedVariantSku;
      let matchedVariant: any = null;

      if (requestedVariantSku && Array.isArray(product.variants) && product.variants.length > 0) {
        matchedVariant = product.variants.find(
          (v: any) => v.sku === requestedVariantSku || v.id === requestedVariantSku
        );
        if (!matchedVariant) {
          throw new Error(`VARIANT_NOT_FOUND: Variant with SKU '${requestedVariantSku}' does not exist for product '${input.productId}'.`);
        }
      }

      // Stock availability check
      const availableStock = matchedVariant && typeof matchedVariant.stock === 'number'
        ? matchedVariant.stock
        : (typeof product.stock === 'number' ? product.stock : 999);

      if (availableStock < input.quantity) {
        const itemLabel = matchedVariant ? `${product.name?.en || product.name} (${matchedVariant.name})` : (product.name?.en || product.name || input.productId);
        throw new Error(`OUT_OF_STOCK: Insufficient stock for '${itemLabel}'. Available: ${availableStock}, requested: ${input.quantity}.`);
      }

      const unitPrice = matchedVariant && matchedVariant.price !== undefined
        ? Number(matchedVariant.price)
        : Number(product.discountPrice || product.price);
      const lineTotal = unitPrice * input.quantity;
      subtotal += lineTotal;

      const itemWeight = (product.weight || 0.2) * input.quantity;
      totalWeight += itemWeight;

      const baseTitle = typeof product.name === 'string' ? product.name : (product.name.en || 'Product');
      const itemTitle = matchedVariant ? `${baseTitle} (${matchedVariant.name})` : baseTitle;

      calculatedItems.push({
        productId: product.id,
        sku: matchedVariant ? matchedVariant.sku : (product.sku || product.id),
        variantSku: matchedVariant ? matchedVariant.sku : undefined,
        variantName: matchedVariant ? matchedVariant.name : undefined,
        title: itemTitle,
        unitPriceLkr: unitPrice,
        quantity: input.quantity,
        lineTotalLkr: lineTotal,
        weightKg: Number(itemWeight.toFixed(2))
      });
    }

    // Shipping Fee Calculation (skip when shipping logistics disabled or pickup/service/experience fulfillment)
    const fulfillment = String(options.fulfillmentType || '').toLowerCase().trim();
    const isNonShippingFulfillment = ['pickup', 'facility', 'onsite', 'experience', 'service', 'reservation'].includes(fulfillment);
    const shippingDisabled = Boolean(options.disableShipping) || isNonShippingFulfillment || (db?.config ? !isShippingLogisticsEnabled(db.config) : false);

    let shippingFee = 0;
    if (!shippingDisabled) {
      const isWesternProvince = ['colombo', 'gampaha', 'kalutara'].includes(destinationDistrict.toLowerCase().trim());
      shippingFee = isWesternProvince ? 350 : 500;
      if (totalWeight > 2) {
        shippingFee += Math.ceil(totalWeight - 2) * 100;
      }
    }

    // Coupon Discount Calculation from Store Catalog State
    let discount = 0;
    if (couponCode && couponCode.trim()) {
      const cleanCode = couponCode.trim().toUpperCase();
      const matchedCoupon = (db?.coupons || []).find((cp: any) => cp.code?.trim().toUpperCase() === cleanCode);
      discount = calculateDiscountFromCoupon(subtotal, matchedCoupon);
    }

    const totalAmount = Math.max(0, subtotal + shippingFee - discount);

    return {
      orderId: generateOrderId(),
      tenantId: 'default',
      items: calculatedItems,
      subtotalLkr: subtotal,
      shippingFeeLkr: shippingFee,
      discountLkr: discount,
      totalAmountLkr: totalAmount,
      currency: 'LKR',
      totalWeightKg: Number(totalWeight.toFixed(2))
    };
  }
}
