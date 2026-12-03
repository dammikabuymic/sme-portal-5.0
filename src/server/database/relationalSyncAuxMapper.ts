import { registerRuntimeSiteTemplates } from '../../utils/templateHelper';
import {
  CANONICAL_INDUSTRY_TYPES,
  INDUSTRY_PROFILES,
  getIndustryContentDefaults,
  registerRuntimeIndustryTemplates
} from '../../data/industryProfiles';
import { getIndustryFooterDefaults } from '../../utils/industry/industryFooterDefaults';
import { resolveCanonicalTenantId } from '../../utils/idGenerator';
import { safeParseJson } from './relationalSyncMappers';

export function hydrateBatch2AuxiliaryTables(db: any, batchResults: any[]): void {
  const safeArr = (val: any): any[] => (Array.isArray(val) ? val : []);
  const aux = batchResults.slice(13);
  const auditLogs = safeArr(aux[0]);
  const glossary = safeArr(aux[1]);
  const translationGlossary = safeArr(aux[2]);
  const translationCache = safeArr(aux[3]);
  const staticTranslations = safeArr(aux[4]);
  const translationMemoryRows = aux[5];
  const mediaRows = aux[6];
  const ffRows = aux[7];
  const tpcRows = aux[8];
  const payRows = aux[9];
  const shpRows = aux[10];
  const palRows = aux[11];
  const indRows = aux[12];
  const attrRows = aux[13];
  const seedTemplateRows = aux[14];
  const siteTemplateRows = aux[15];

  db.auditLogs = auditLogs.map((log: any) => ({
    id: log.id,
    user: log.username,
    action: log.action,
    details: log.details,
    userEmail: log.user_email || undefined,
    userRole: log.user_role || undefined,
    tenantId: resolveCanonicalTenantId(log.tenant_id),
    timestamp: log.created_at ? new Date(log.created_at).toISOString() : new Date().toISOString()
  }));

  db.glossary = glossary.map((item: any) => ({
    id: item.id,
    term: item.term,
    definition: safeParseJson(item.definition, item.definition),
    category: item.category
  }));

  db.translationGlossary = translationGlossary.map((item: any) => ({
    id: item.id || undefined,
    term_si: item.term_si,
    term_en: item.term_en,
    term_ta: item.term_ta
  }));

  db.translationCache = translationCache.map((item: any) => ({
    id: item.id || undefined,
    sinhala_text: item.sinhala_text,
    english_text: item.english_text,
    tamil_text: item.tamil_text,
    context: item.context,
    confidence: item.confidence ? Number(item.confidence) : undefined,
    requires_review: item.requires_review,
    low_confidence_reason: item.low_confidence_reason,
    created_at: item.created_at ? new Date(item.created_at).toISOString() : undefined
  }));

  db.staticTranslations = staticTranslations.map((item: any) => ({
    id: item.id || undefined,
    key: item.key,
    en: item.en,
    si: item.si,
    ta: item.ta
  }));

  if (Array.isArray(translationMemoryRows)) {
    db.translationMemory = translationMemoryRows.map((item: any) => ({
      id: item.id,
      language_from: item.language_from,
      language_to: item.language_to,
      source_text: item.source_text,
      translated_text: item.translated_text,
      confidence: Number(item.confidence),
      source: item.source,
      translation_source: item.translation_source || item.source,
      version: item.version ? Number(item.version) : 1,
      created_at: item.created_at
    }));
  }

  if (Array.isArray(mediaRows)) {
    db.mediaAssets = mediaRows.map((m: any) => ({
      id: m.id,
      publicId: m.public_id,
      url: m.url,
      secureUrl: m.secure_url,
      format: m.format,
      bytes: m.bytes !== null && m.bytes !== undefined ? Number(m.bytes) : undefined,
      width: m.width !== null && m.width !== undefined ? Number(m.width) : undefined,
      height: m.height !== null && m.height !== undefined ? Number(m.height) : undefined,
      folder: m.folder,
      tenantId: resolveCanonicalTenantId(m.tenant_id),
      createdAt: m.created_at ? new Date(m.created_at).toISOString() : undefined
    }));
  }

  if (Array.isArray(ffRows)) {
    db.featureFlags = ffRows.map((f: any) => ({
      id: f.id,
      systemUid: f.system_uid || f.id,
      featureKey: f.feature_key,
      name: f.name,
      description: f.description,
      enabled: Boolean(f.enabled),
      category: f.category,
      moduleKey: f.module_key,
      isSystemCore: Boolean(f.is_system_core),
      rolloutPercentage: Number(f.rollout_percentage ?? 100),
      tenantId: resolveCanonicalTenantId(f.tenant_id),
      updatedBy: f.updated_by
    }));
  }

  if (Array.isArray(tpcRows)) {
    db.tenantProviderConfigs = tpcRows.map((p: any) => ({
      id: p.id,
      systemUid: p.system_uid || p.id,
      tenantId: resolveCanonicalTenantId(p.tenant_id),
      providerId: p.provider_id,
      category: p.category,
      environment: p.environment,
      merchantId: p.merchant_id,
      secretReference: p.secret_reference,
      enabled: Boolean(p.enabled)
    }));
  }

  if (Array.isArray(payRows)) {
    db.payments = payRows.map((p: any) => ({
      id: p.id,
      paymentId: p.payment_id || p.id,
      orderId: p.order_id,
      tenantId: resolveCanonicalTenantId(p.tenant_id),
      provider: p.provider,
      transactionId: p.transaction_id,
      amount: Number(p.amount || 0),
      currency: p.currency || 'LKR',
      normalizedStatus: p.normalized_status,
      idempotencyKey: p.idempotency_key
    }));
  }

  if (Array.isArray(shpRows)) {
    db.shipments = shpRows.map((s: any) => ({
      id: s.id,
      shipmentId: s.shipment_id || s.id,
      orderId: s.order_id,
      tenantId: resolveCanonicalTenantId(s.tenant_id),
      provider: s.provider,
      trackingNumber: s.tracking_number,
      trackingUrl: s.tracking_url,
      status: s.status,
      shippingCostLkr: Number(s.shipping_cost_lkr || 0),
      isCod: Boolean(s.is_cod),
      codAmountLkr: Number(s.cod_amount_lkr || 0)
    }));
  }

  if (Array.isArray(palRows)) {
    db.paymentAuditLogs = palRows.map((a: any) => ({
      id: a.id,
      auditUid: a.audit_uid || a.id,
      paymentId: a.payment_id,
      orderId: a.order_id,
      tenantId: resolveCanonicalTenantId(a.tenant_id),
      previousState: a.previous_state,
      newState: a.new_state,
      providerId: a.provider_id,
      transactionId: a.transaction_id,
      actor: a.actor,
      reason: a.reason
    }));
  }

  if (Array.isArray(indRows)) {
    db.industries = indRows.map((ind: any) => ({
      id: ind.id,
      system_uid: ind.system_uid || ind.id,
      industry_id: ind.industry_id,
      name: safeParseJson(ind.name),
      description: safeParseJson(ind.description),
      icon_name: ind.icon_name,
      default_unit: ind.default_unit,
      is_active: Boolean(ind.is_active)
    }));
  }

  if (Array.isArray(attrRows)) {
    db.industryAttributes = attrRows.map((attr: any) => ({
      id: attr.id,
      attribute_id: attr.attribute_id,
      system_uid: attr.system_uid || attr.id,
      industry_uid: attr.industry_uid,
      industry_id: attr.industry_id,
      attribute_key: attr.attribute_key,
      attribute_label: safeParseJson(attr.attribute_label),
      attribute_type: attr.attribute_type,
      options: safeParseJson(attr.options, []),
      placeholder: attr.placeholder,
      unit: attr.unit
    }));
  }

  if (Array.isArray(seedTemplateRows) && seedTemplateRows.length > 0) {
    const dbTemplates = seedTemplateRows.map((r: any) => ({
      id: String(r.industry_id || r.id),
      industry_id: String(r.industry_id || r.id),
      group_id: r.group_id,
      name: safeParseJson(r.name),
      description: safeParseJson(r.description),
      icon_name: r.icon_name,
      default_unit: r.default_unit,
      workflow_type: r.workflow_type,
      pricing_model: r.pricing_model,
      inventory_model: r.inventory_model,
      shipping_workflow: r.shipping_workflow,
      hero_badge: safeParseJson(r.hero_badge),
      hero_slogan: safeParseJson(r.hero_slogan),
      hero_subtext: safeParseJson(r.hero_subtext),
      sample_categories: safeParseJson(r.sample_categories, []),
      sample_products: safeParseJson(r.sample_products, []),
      sample_coupons: safeParseJson(r.sample_coupons, []),
      attributes: safeParseJson(r.attributes, []),
      content_defaults: safeParseJson(r.content_defaults, {}),
      version: r.version || '1.0.0'
    }));
    const existingIds = new Set(dbTemplates.map((t: any) => t.id));
    for (const cid of CANONICAL_INDUSTRY_TYPES) {
      if (existingIds.has(cid)) continue;
      const profile = INDUSTRY_PROFILES[cid];
      if (!profile) continue;
      const base = getIndustryContentDefaults(cid);
      const footerDef = getIndustryFooterDefaults(cid, base.title, base.trustPillars);
      dbTemplates.push({
        id: profile.id,
        industry_id: profile.id,
        group_id: profile.group,
        name: profile.name,
        description: profile.description,
        icon_name: profile.iconName,
        default_unit: profile.defaultUnit,
        workflow_type: profile.workflowType,
        pricing_model: profile.pricingModel,
        inventory_model: profile.inventoryModel,
        shipping_workflow: profile.shippingOrBookingWorkflow,
        hero_badge: profile.heroBadge,
        hero_slogan: profile.heroSlogan,
        hero_subtext: profile.heroSubtext,
        sample_categories: profile.sampleCategories || [],
        sample_products: profile.sampleProducts || [],
        sample_coupons: profile.sampleCoupons || [],
        attributes: profile.attributes || [],
        content_defaults: { ...base, ...footerDef },
        version: '1.0.0'
      });
    }
    db.industryTemplates = dbTemplates;
    registerRuntimeIndustryTemplates(db.industryTemplates);
  }

  if (Array.isArray(siteTemplateRows) && siteTemplateRows.length > 0) {
    db.siteTemplates = siteTemplateRows.map((t: any) => {
      const parsedSettings = typeof t.settings === 'string' ? safeParseJson(t.settings) || {} : (t.settings || {});
      return {
        template_id: t.template_id,
        template_number: t.template_number,
        template_name: t.template_name,
        template_ref: t.template_ref,
        base_layout: t.base_layout || parsedSettings?.baseLayout || 'emerald',
        description: t.description,
        is_active: Boolean(t.is_active),
        is_user_selected: Boolean(t.is_user_selected),
        settings: parsedSettings,
        content_config: typeof t.content_config === 'string' ? safeParseJson(t.content_config) || {} : (t.content_config || {}),
        updated_at: t.updated_at
      };
    });
    registerRuntimeSiteTemplates(db.siteTemplates);
  }
}
