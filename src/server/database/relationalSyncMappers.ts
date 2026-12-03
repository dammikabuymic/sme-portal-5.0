import { isForeignSampleCategory, isForeignSampleProduct } from '../core/industryAuthority';
import { mapRowToOrderEntity } from './repositories/orderMapper';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
export { hydrateBatch2AuxiliaryTables } from './relationalSyncAuxMapper';

export function safeParseJson(val: any, fallback: any = val) {
  if (typeof val !== 'string') return val ?? fallback;
  try {
    return JSON.parse(val);
  } catch {
    return val;
  }
}

export function hydrateBatch1CoreTables(
  db: any,
  batchResults: any[],
  authoritativeIndustry: string
): void {
  const safeArr = (val: any): any[] => (Array.isArray(val) ? val : []);
  const coupons = safeArr(batchResults[0]);
  const promoters = safeArr(batchResults[1]);
  const promoEvents = batchResults[2];
  const tracking = safeArr(batchResults[3]);
  const categories = safeArr(batchResults[4]);
  const products = safeArr(batchResults[5]);
  const orders = safeArr(batchResults[6]);
  const slipRows = batchResults[7];
  const customers = safeArr(batchResults[8]);
  const staffList = safeArr(batchResults[9]);
  const districts = safeArr(batchResults[10]);
  const couriers = safeArr(batchResults[11]);
  const pickupLocations = safeArr(batchResults[12]);

  db.coupons = coupons.map((c: any) => ({
    id: c.id,
    customId: c.custom_id || c.customId || undefined,
    code: c.code,
    name: c.name,
    description: c.description,
    discountType: c.discount_type,
    discountValue: Number(c.discount_value),
    minimumOrderAmount: c.minimum_order_amount ? Number(c.minimum_order_amount) : undefined,
    usageLimit: c.usage_limit ? Number(c.usage_limit) : undefined,
    usageCount: c.usage_count ? Number(c.usage_count) : 0,
    startDate: c.start_date,
    endDate: c.end_date,
    isActive: c.is_active,
    tenantId: resolveCanonicalTenantId(c.tenant_id)
  }));

  db.referralPromoters = promoters.map((p: any) => ({
    id: p.id,
    customId: p.custom_id || p.customId || undefined,
    name: p.name,
    email: p.email,
    mobileNo: p.mobile_no,
    referralCode: p.referral_code,
    commissionRate: Number(p.commission_rate),
    totalEarnings: Number(p.total_earnings),
    isActive: p.is_active,
    createdAt: p.created_at,
    tenantId: resolveCanonicalTenantId(p.tenant_id)
  }));

  if (Array.isArray(promoEvents)) {
    db.announcements = promoEvents.map((ev: any) => ({
      id: ev.id,
      customId: ev.custom_id || ev.customId || undefined,
      title: safeParseJson(ev.title),
      subtitle: ev.subtitle ? safeParseJson(ev.subtitle) : undefined,
      message: ev.message ? safeParseJson(ev.message) : undefined,
      badge: ev.badge ? safeParseJson(ev.badge) : undefined,
      bannerImage: ev.banner_image || undefined,
      couponCode: ev.coupon_code || undefined,
      promoterId: ev.promoter_id || undefined,
      startDate: ev.start_date ? new Date(ev.start_date).toISOString() : undefined,
      endDate: ev.end_date ? new Date(ev.end_date).toISOString() : undefined,
      isActive: ev.is_active !== false,
      targetPage: ev.target_page || 'all',
      bgGradient: ev.bg_gradient || undefined,
      textColor: ev.text_color || undefined,
      linkUrl: ev.link_url || undefined,
      createdAt: ev.created_at ? new Date(ev.created_at).toISOString() : undefined,
      tenantId: resolveCanonicalTenantId(ev.tenant_id)
    }));
  }

  db.referralTracking = tracking.map((t: any) => ({
    id: t.id,
    promoterId: t.promoter_id,
    customerId: t.customer_id || undefined,
    customerName: t.customer_name,
    orderId: t.order_id,
    orderNo: t.order_no,
    orderTotal: Number(t.order_total),
    couponCode: t.coupon_code,
    commissionAmount: Number(t.commission_amount),
    status: t.status,
    createdAt: t.created_at
  }));

  db.categories = categories
    .map((cat: any) => ({
      id: cat.id,
      customId: cat.custom_id || cat.customId || undefined,
      name: safeParseJson(cat.name),
      description: cat.description ? safeParseJson(cat.description, '') : '',
      image: cat.image || '',
      icon: cat.icon || undefined,
      visualType: cat.visual_type || undefined,
      isSampleSeed: Boolean(cat.is_sample_seed),
      seedIdentifier: cat.seed_identifier || undefined,
      seedIndustryId: cat.seed_industry_id || undefined,
      seedBatchId: cat.seed_batch_id || undefined,
      templateVersion: cat.template_version || undefined,
      isCustomized: Boolean(cat.is_customized),
      tenantId: resolveCanonicalTenantId(cat.tenant_id)
    }))
    .filter((cat: any) => !isForeignSampleCategory(cat, authoritativeIndustry));

  db.products = products
    .map((prod: any) => ({
      id: prod.id,
      customId: prod.custom_id || prod.customId || undefined,
      name: safeParseJson(prod.name),
      description: prod.description ? safeParseJson(prod.description, '') : '',
      categoryId: prod.category_id,
      price: Number(prod.price),
      discountPrice: prod.discount_price ? Number(prod.discount_price) : undefined,
      images: safeParseJson(prod.images, []),
      stock: Number(prod.stock),
      isFeatured: prod.is_featured,
      rating: Number(prod.rating),
      reviews: safeParseJson(prod.reviews, []),
      sku: prod.sku,
      weight: prod.weight ? Number(prod.weight) : undefined,
      variants: safeParseJson(prod.variants, []),
      attributes: prod.attributes ? safeParseJson(prod.attributes) : undefined,
      notes: prod.notes ? safeParseJson(prod.notes) : undefined,
      additionalInfo: prod.additional_info ? safeParseJson(prod.additional_info) : undefined,
      badges: prod.badges || undefined,
      isSampleSeed: Boolean(prod.is_sample_seed),
      seedIdentifier: prod.seed_identifier || undefined,
      seedIndustryId: prod.seed_industry_id || undefined,
      seedBatchId: prod.seed_batch_id || undefined,
      templateVersion: prod.template_version || undefined,
      isCustomized: Boolean(prod.is_customized),
      tenantId: resolveCanonicalTenantId(prod.tenant_id)
    }))
    .filter((prod: any) => !isForeignSampleProduct(prod, authoritativeIndustry));

  const slipsByOrder = new Map<string, any[]>();
  if (Array.isArray(slipRows)) {
    for (const s of slipRows) {
      const oid = String(s.order_id || '');
      if (!oid) continue;
      if (!slipsByOrder.has(oid)) slipsByOrder.set(oid, []);
      slipsByOrder.get(oid)!.push(s);
    }
  }
  db.orders = orders.map((ord: any) => {
    const entity = mapRowToOrderEntity(ord, resolveCanonicalTenantId(ord.tenant_id));
    const orderSlips = slipsByOrder.get(entity.id);
    if (orderSlips && orderSlips.length > 0) {
      const activeSlip = orderSlips.find((s) => String(s.status || '').toUpperCase() !== 'REJECTED') || orderSlips[0];
      entity.bankSlipUrl = activeSlip.slip_url || entity.bankSlipUrl;
      entity.bankSlipUploadedAt = activeSlip.uploaded_at ? new Date(activeSlip.uploaded_at).toISOString() : entity.bankSlipUploadedAt;
      entity.bankSlipTiming = entity.bankSlipTiming || 'now';
      entity.bankSlipDetails = {
        ...(entity.bankSlipDetails || {}),
        depositDate: activeSlip.deposit_date || entity.bankSlipDetails?.depositDate || '',
        depositAmount: activeSlip.amount_lkr !== undefined && activeSlip.amount_lkr !== null ? Number(activeSlip.amount_lkr) : (entity.bankSlipDetails?.depositAmount || entity.total),
        bankName: activeSlip.bank_name || entity.bankSlipDetails?.bankName || '',
        branchName: activeSlip.branch_name || entity.bankSlipDetails?.branchName || '',
        lastFourDigits: activeSlip.last_four_digits || entity.bankSlipDetails?.lastFourDigits || '',
        referenceNo: activeSlip.reference_no || entity.bankSlipDetails?.referenceNo || entity.id,
        destinationAccount: activeSlip.destination_account || entity.bankSlipDetails?.destinationAccount,
        depositorName: activeSlip.depositor_name || entity.bankSlipDetails?.depositorName,
        notes: activeSlip.notes || entity.bankSlipDetails?.notes,
        isStatementMatched: Boolean(activeSlip.is_statement_matched),
        statementMatchDate: activeSlip.statement_match_date ? new Date(activeSlip.statement_match_date).toISOString() : undefined,
        verifiedBy: activeSlip.verified_by || entity.bankSlipDetails?.verifiedBy,
        verifiedAt: activeSlip.verified_at ? new Date(activeSlip.verified_at).toISOString() : entity.bankSlipDetails?.verifiedAt,
        rejectionReason: activeSlip.rejection_reason || undefined,
        slipId: activeSlip.id,
        cloudinaryPublicId: activeSlip.cloudinary_public_id || undefined,
        fileHash: activeSlip.file_hash || undefined,
        resourceType: activeSlip.resource_type || undefined,
        format: activeSlip.format || undefined,
        originalFilename: activeSlip.original_filename || undefined,
        fileMimeType: activeSlip.file_mime_type || undefined,
        receiptDeletionStatus: activeSlip.receipt_deletion_status || undefined,
        receiptDeletionDueAt: activeSlip.receipt_deletion_due_at ? new Date(activeSlip.receipt_deletion_due_at).toISOString() : undefined,
        receiptDeletedAt: activeSlip.receipt_deleted_at ? new Date(activeSlip.receipt_deleted_at).toISOString() : undefined,
        retentionHold: Boolean(activeSlip.retention_hold),
        retentionHoldReason: activeSlip.retention_hold_reason || undefined
      };
      entity.bankSlipHistory = orderSlips.map((s) => ({
        id: s.id,
        status: s.status,
        referenceNo: s.reference_no || undefined,
        amountLkr: s.amount_lkr !== undefined ? Number(s.amount_lkr) : undefined,
        bankName: s.bank_name || undefined,
        branchName: s.branch_name || undefined,
        depositDate: s.deposit_date || undefined,
        slipUrl: s.slip_url || undefined,
        fileMimeType: s.file_mime_type || undefined,
        originalFilename: s.original_filename || undefined,
        isStatementMatched: Boolean(s.is_statement_matched),
        statementMatchDate: s.statement_match_date ? new Date(s.statement_match_date).toISOString() : undefined,
        verifiedBy: s.verified_by || undefined,
        verifiedAt: s.verified_at ? new Date(s.verified_at).toISOString() : undefined,
        rejectionReason: s.rejection_reason || undefined,
        receiptDeletionStatus: s.receipt_deletion_status || undefined,
        retentionHold: Boolean(s.retention_hold),
        uploadedAt: s.uploaded_at ? new Date(s.uploaded_at).toISOString() : undefined
      }));
    }
    return entity;
  });

  db.customers = customers.map((cust: any) => ({
    id: cust.id,
    name: cust.name,
    firstName: cust.first_name || (cust.name ? cust.name.split(' ')[0] : ''),
    surname: cust.surname || (cust.name && cust.name.includes(' ') ? cust.name.split(' ').slice(1).join(' ') : ''),
    email: cust.email,
    phone: cust.phone,
    address: cust.address,
    addrHomeNo: cust.addr_home_no || '',
    addrStreet: cust.addr_street || '',
    addrLine1: cust.addr_line1 || '',
    addrLine2: cust.addr_line2 || '',
    postalCode: cust.postal_code || '',
    wishlist: safeParseJson(cust.wishlist, []),
    riskScore: cust.risk_score ? Number(cust.risk_score) : undefined,
    isBlacklisted: cust.is_blacklisted,
    createdAt: cust.created_at ? new Date(cust.created_at).toISOString() : new Date().toISOString(),
    tenantId: resolveCanonicalTenantId(cust.tenant_id)
  }));

  db.staff = staffList.map((st: any) => ({
    id: st.id,
    name: st.name,
    email: st.email,
    role: st.role,
    phone: st.phone || undefined,
    active: Boolean(st.is_active ?? st.active ?? true),
    tenantId: resolveCanonicalTenantId(st.tenant_id)
  }));

  db.districts = districts.map((dist: any) => ({
    id: dist.id,
    name: safeParseJson(dist.name),
    province: dist.province || undefined,
    deliveryAvailable: dist.delivery_available !== false,
    deliveryFee: Number(dist.delivery_fee ?? dist.delivery_charge ?? 350),
    deliveryCharge: Number(dist.delivery_charge ?? dist.delivery_fee ?? 350),
    deliveryTime: dist.delivery_time || dist.estimated_days || '2-3 days',
    estimatedDays: dist.estimated_days || dist.delivery_time || '2-3 days',
    isActive: dist.is_active !== false,
    tenantId: resolveCanonicalTenantId(dist.tenant_id)
  }));
  if (!Array.isArray(db.deliveryDistricts) || db.deliveryDistricts.length === 0) {
    db.deliveryDistricts = db.districts;
  }

  db.couriers = couriers.map((cr: any) => {
    const parsedRates = cr.rates ? safeParseJson(cr.rates, {}) : {};
    return {
      id: cr.id,
      name: cr.name,
      trackingUrl: cr.tracking_url || cr.tracking_url_template || undefined,
      baseRate: Number(cr.base_rate ?? parsedRates?.baseRate ?? 350),
      firstKgRate: parsedRates?.firstKgRate ? Number(parsedRates.firstKgRate) : undefined,
      additionalKgRate: parsedRates?.additionalKgRate ? Number(parsedRates.additionalKgRate) : undefined,
      isActive: cr.is_active !== false,
      tenantId: resolveCanonicalTenantId(cr.tenant_id)
    };
  });

  db.pickupLocations = pickupLocations.map((pl: any) => ({
    id: pl.id,
    name: pl.name,
    address: pl.address,
    city: pl.city || 'Colombo',
    phone: pl.phone,
    hours: pl.hours,
    isActive: pl.is_active !== false,
    tenantId: resolveCanonicalTenantId(pl.tenant_id)
  }));
}
