import {
  CANONICAL_DEFAULT_TENANT_ID,
  CANONICAL_SYSTEM_TENANT_ID,
  ID_PREFIX,
  type IdPrefix,
  extractDomainCode,
  generateDeterministicSystemId,
  generateRawUuid,
  generateSystemId,
  isDefaultTenantIdentifier,
  resolveCanonicalTenantId
} from './id/idCore';

export {
  CANONICAL_SYSTEM_TENANT_ID,
  CANONICAL_DEFAULT_TENANT_ID,
  ID_PREFIX,
  type IdPrefix,
  extractDomainCode,
  resolveCanonicalTenantId,
  isDefaultTenantIdentifier,
  generateRawUuid,
  generateSystemId,
  generateDeterministicSystemId
};

const LEGACY_UUID_BLOB_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const LOGICAL_SYSTEM_ID_REGEX = /^[A-Z]{2,5}(-[A-Z0-9]{2,10}){1,3}$/;

export const generateProductId = (categoryOrName?: string) => generateSystemId(ID_PREFIX.PRODUCT, categoryOrName);
export const generateVariantId = (skuOrName?: string) => generateSystemId(ID_PREFIX.VARIANT, skuOrName);
export const generateVariantCategoryId = (name?: string) => generateSystemId(ID_PREFIX.VARIANT_CATEGORY, name);
export const generateAttributeId = (industryOrKey?: string) => generateSystemId(ID_PREFIX.ATTRIBUTE, industryOrKey);
export const generateCategoryId = (name?: string) => generateSystemId(ID_PREFIX.CATEGORY, name);
export const generateOrderId = (yymm?: string) => generateSystemId(ID_PREFIX.ORDER, yymm);
export const generateUserId = (role?: string) => generateSystemId(ID_PREFIX.USER, role);
export const generateCustomerId = (districtOrRegion?: string) => generateSystemId(ID_PREFIX.CUSTOMER, districtOrRegion);
export const generateStaffId = (role?: string) => generateSystemId(ID_PREFIX.STAFF, role);
export const generateCouponId = (code?: string) => generateSystemId(ID_PREFIX.COUPON, code);
export const generatePromoterId = (name?: string) => generateSystemId(ID_PREFIX.PROMOTER, name);
export const generatePromotionEventId = (title?: string) => generateSystemId(ID_PREFIX.PROMOTION_EVENT, title);
export const generateReferralTrackId = (yymm?: string) => generateSystemId(ID_PREFIX.REFERRAL_TRACK, yymm);
export const generateInquiryId = (yymm?: string) => generateSystemId(ID_PREFIX.INQUIRY, yymm);
export const generateReturnId = (yymm?: string) => generateSystemId(ID_PREFIX.RETURN_REQUEST, yymm);
export const generateAuditLogId = (action?: string) => generateSystemId(ID_PREFIX.AUDIT_LOG, action);
export const generateDefectiveLogId = (yymm?: string) => generateSystemId(ID_PREFIX.DEFECTIVE_LOG, yymm);
export const generatePasswordHistoryId = (userRef?: string) => generateSystemId(ID_PREFIX.PASSWORD_HISTORY, userRef);
export const generateSeedBatchId = (industryId?: string) => generateSystemId(ID_PREFIX.SEED_BATCH, industryId);
export const generateUpgradeRequestId = (yymm?: string) => generateSystemId(ID_PREFIX.UPGRADE_REQUEST, yymm);
export const generateMediaId = (folderOrYymm?: string) => generateSystemId(ID_PREFIX.MEDIA, folderOrYymm);
export const generateGlossaryId = (categoryOrTerm?: string) => generateSystemId(ID_PREFIX.GLOSSARY, categoryOrTerm);
export const generateDistrictId = (provinceOrName?: string) => generateSystemId(ID_PREFIX.DISTRICT, provinceOrName);
export const generateCourierId = (name?: string) => generateSystemId(ID_PREFIX.COURIER, name);
export const generatePickupId = (city?: string) => generateSystemId(ID_PREFIX.PICKUP, city);
export const generateBankId = (bankName?: string) => generateSystemId(ID_PREFIX.BANK, bankName);
export const generateNotificationId = (channel?: string) => generateSystemId(ID_PREFIX.NOTIFICATION, channel);
export const generateSubscriberId = (yymm?: string) => generateSystemId(ID_PREFIX.SUBSCRIBER, yymm);
export const generateCampaignId = (name?: string) => generateSystemId(ID_PREFIX.CAMPAIGN, name);
export const generateMigrationJobId = (tag?: string) => generateSystemId(ID_PREFIX.MIGRATION_JOB, tag);
export const generateMigrationAuditId = (tag?: string) => generateSystemId(ID_PREFIX.MIGRATION_AUDIT, tag);
export const generateMigrationRecordId = (ver?: string) =>
  ver
    ? `MGR-SCH-${String(ver).toUpperCase().replace(/[^A-Z0-9]/g, '')}`
    : generateSystemId(ID_PREFIX.MIGRATION_RECORD, 'SCH');
export const generateBackupId = (tag?: string) => generateSystemId(ID_PREFIX.BACKUP, tag);
export const generateQueueId = (tag?: string) => generateSystemId(ID_PREFIX.QUEUE, tag);
export const generateCmsId = (key?: string) => generateSystemId(ID_PREFIX.CMS, key);
export const generateAdjustmentId = (reason?: string) => generateSystemId(ID_PREFIX.ADJUSTMENT, reason);
export const generateCtsId = (langPair?: string) => generateSystemId(ID_PREFIX.CTS, langPair);
export const generateSlideId = (label?: string) => generateSystemId(ID_PREFIX.SLIDE, label);
export const generateEventId = (eventType?: string) => generateSystemId(ID_PREFIX.EVENT, eventType);
export const generateFeatureFlagId = (category?: string) => generateSystemId(ID_PREFIX.FEATURE_FLAG, category);
export const generateConfigId = (key?: string) => generateSystemId(ID_PREFIX.CONFIG, key);
export const generateTemplateId = (theme?: string) => generateSystemId(ID_PREFIX.TEMPLATE, theme);
export const generateIndustryUid = (industryId?: string) => generateSystemId(ID_PREFIX.INDUSTRY, industryId);
export const generateIndustryTemplateUid = (industryId?: string) => generateSystemId(ID_PREFIX.INDUSTRY_TEMPLATE, industryId);
export const generateTenantUid = (nameOrSlug?: string) => generateSystemId(ID_PREFIX.TENANT, nameOrSlug);
export const generateTenantProviderConfigId = (provider?: string) => generateSystemId(ID_PREFIX.TENANT_PROVIDER_CONFIG, provider);
export const generateTranslationGlossaryId = (lang?: string) => generateSystemId(ID_PREFIX.TRANSLATION_GLOSSARY, lang);
export const generateTranslationCacheId = (ctx?: string) => generateSystemId(ID_PREFIX.TRANSLATION_CACHE, ctx);
export const generateStaticTranslationId = (area?: string) => generateSystemId(ID_PREFIX.STATIC_TRANSLATION, area);
export const generateTranslationMemoryId = (langPair?: string) => generateSystemId(ID_PREFIX.TRANSLATION_MEMORY, langPair);
export const generatePaymentId = (provider?: string) => generateSystemId(ID_PREFIX.PAYMENT, provider);
export const generateShipmentId = (provider?: string) => generateSystemId(ID_PREFIX.SHIPMENT, provider);
export const generateReservationId = (yymm?: string) => generateSystemId(ID_PREFIX.RESERVATION, yymm);
export const generatePaymentAuditId = (provider?: string) => generateSystemId(ID_PREFIX.PAYMENT_AUDIT, provider);
export const generateWebhookEventId = (provider?: string) => generateSystemId(ID_PREFIX.WEBHOOK_EVENT, provider);
export const generateIdempotencyUid = (scope?: string) => generateSystemId(ID_PREFIX.IDEMPOTENCY, scope);
export const generateRateLimitUid = (scope?: string) => generateSystemId(ID_PREFIX.RATE_LIMIT, scope);
export const generateReviewId = (context?: string) => generateSystemId(ID_PREFIX.REVIEW, context);
export const generateStoreDbId = () => 'STR-DB-DEF01';
export const generateStoreConfigId = (scope?: string) =>
  !scope || scope === 'default' || scope === 'default-tenant' || scope === CANONICAL_DEFAULT_TENANT_ID
    ? 'STR-CFG-DEF01'
    : generateDeterministicSystemId(ID_PREFIX.STORE_STATE, `store_config:${scope}`, 'CFG');
export const generateRequestId = (scope?: string) => generateSystemId(ID_PREFIX.REQUEST, scope);
export const generateSupportTicketId = (yymm?: string) => generateSystemId(ID_PREFIX.SUPPORT_TICKET, yymm);
export const generateTokenId = (scope?: string) => generateSystemId(ID_PREFIX.TOKEN, scope);

export function normalizeCustomId(value?: string | null): string | undefined {
  if (value === undefined || value === null) return undefined;
  const trimmed = String(value)
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .toUpperCase()
    .slice(0, 80);
  return trimmed.length > 0 ? trimmed : undefined;
}

export function isDuplicateCustomId(
  records: Array<{ id?: string; customId?: string | null; tenantId?: string | null }>,
  candidateCustomId?: string | null,
  currentRecordId?: string,
  tenantId?: string
): boolean {
  const normalizedCandidate = normalizeCustomId(candidateCustomId);
  if (!normalizedCandidate) return false;

  const canonicalTargetTenant = tenantId ? resolveCanonicalTenantId(tenantId) : undefined;

  return records.some((item) => {
    if (!item) return false;
    if (currentRecordId && item.id === currentRecordId) return false;
    if (canonicalTargetTenant && item.tenantId && resolveCanonicalTenantId(item.tenantId) !== canonicalTargetTenant) {
      return false;
    }
    const itemCustomId = normalizeCustomId(item.customId);
    return Boolean(itemCustomId && itemCustomId === normalizedCandidate);
  });
}

export function isValidStandardSystemId(id: string, expectedPrefix?: IdPrefix): boolean {
  if (!id || typeof id !== 'string') return false;
  if (id.length > 36) return false;
  if (LEGACY_UUID_BLOB_REGEX.test(id)) return false;

  if (!LOGICAL_SYSTEM_ID_REGEX.test(id)) {
    return false;
  }

  if (expectedPrefix) {
    const clean = String(expectedPrefix).toUpperCase().replace(/[^A-Z0-9]/g, '');
    return id.startsWith(`${clean}-`);
  }
  return true;
}
