import { getIndustryContentDefaults } from '../../../data/industry-profiles/industryContentDefaults';

export interface InitialSetupOptions {
  tenantId: string;
  userId: string;
  idempotencyKey: string;
  secrets?: Record<string, any> | null;
  createPoolFn?: (connectionString: string) => any;
}

export interface InitialSetupResult {
  success: boolean;
  tenantId: string;
  setupRunId: string;
  attemptVersion?: number;
  industryId: string;
  status: string;
  completedAt: string;
}

export interface SuperAdminMaintenanceOptions {
  tenantId: string;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  draftData: Record<string, any>;
  confirmOverwrite: boolean;
  reason: string;
  expectedConfigVersion?: number;
  secrets?: Record<string, any> | null;
  createPoolFn?: (connectionString: string) => any;
}

export interface ConfigChangedField {
  field: string;
  previous: any;
  next: any;
}

export interface SuperAdminMaintenanceResult {
  success: boolean;
  mode: 'SUPERADMIN_MAINTENANCE';
  tenantId: string;
  industryId: string;
  onboardingStatus: string;
  configVersion: number;
  revisionVersion: number;
  revisionId: string;
  changedFields: ConfigChangedField[];
  updatedAt: string;
}

export type SetupTestHookPoint =
  | 'AFTER_CLAIM'
  | 'AFTER_CONFIG_WRITE'
  | 'BEFORE_FAILURE_AUDIT_COMMIT';

export interface SetupTestHookContext {
  tenantId: string;
  idempotencyKey: string;
  attemptVersion: number;
  setupRunId: string;
}

type SetupTestHookFn = (point: SetupTestHookPoint, ctx: SetupTestHookContext) => Promise<void> | void;
let activeSetupTestHook: SetupTestHookFn | null = null;

/**
 * Test-only hook for deterministic concurrency and failure-injection verification.
 * Strictly inert outside NODE_ENV=test.
 */
export function setSetupTestHook(fn: SetupTestHookFn | null): void {
  if (process.env.NODE_ENV !== 'test') return;
  activeSetupTestHook = fn;
}

export async function triggerSetupTestHook(point: SetupTestHookPoint, ctx: SetupTestHookContext): Promise<void> {
  if (process.env.NODE_ENV === 'test' && activeSetupTestHook) {
    await activeSetupTestHook(point, ctx);
  }
}

export function sanitizeSetupError(err: any): { errorCode: string; errorMessage: string } {
  const rawMsg = String(err?.message || 'Setup execution failed');
  let errorCode = 'SETUP_EXECUTION_ERROR';

  if (rawMsg.includes('FENCING_TOKEN_SUPERSEDED')) {
    errorCode = 'FENCING_TOKEN_SUPERSEDED';
  } else if (rawMsg.includes('ONBOARDING_ALREADY_COMPLETED')) {
    errorCode = 'ONBOARDING_ALREADY_COMPLETED';
  } else if (rawMsg.includes('TRANSACTION_IN_PROGRESS')) {
    errorCode = 'TRANSACTION_IN_PROGRESS';
  } else if (rawMsg.includes('SETUP_CONCURRENCY_CONFLICT')) {
    errorCode = 'SETUP_CONCURRENCY_CONFLICT';
  } else if (rawMsg.includes('CONCURRENT_MODIFICATION_CONFLICT')) {
    errorCode = 'CONCURRENT_MODIFICATION_CONFLICT';
  }

  let sanitized = rawMsg
    .replace(/(postgres(?:ql)?:\/\/[^\s'"]+)/gi, '[REDACTED_DB_URI]')
    .replace(/(password|passwd|secret|token|api[_-]?key)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .replace(/([a-zA-Z0-9_\-.]+)@([a-zA-Z0-9_\-.]+)/g, '[EMAIL_REDACTED]');

  if (
    /\b(SELECT\s+.+\s+FROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|ALTER\s+TABLE|CREATE\s+TABLE|syntax error at or near|relation\s+"[^"]+"\s+does not exist|column\s+"[^"]+"\s+of relation)\b/i.test(
      sanitized
    )
  ) {
    sanitized = `${errorCode}: Database transaction failed safely and was rolled back.`;
  }

  return {
    errorCode,
    errorMessage: sanitized.slice(0, 500)
  };
}

export function buildStoreConfigFromOnboardingDraft(params: {
  draftData: Record<string, any>;
  currentConfig: Record<string, any>;
  industryId: string;
  contentDefaults: Record<string, any>;
  onboardingStatus: string;
  preserveHeroWhenCustomized?: boolean;
}): Record<string, any> {
  const { draftData, currentConfig, industryId, contentDefaults, onboardingStatus, preserveHeroWhenCustomized } = params;
  const businessProfile = draftData.businessProfile || {};
  const storeSettings = draftData.storeSettings || {};
  const paymentSetup = draftData.paymentSetup || {};

  const resolvedStoreName = String(
    storeSettings.storeName ||
    businessProfile.displayName ||
    businessProfile.businessName ||
    currentConfig?.storeName ||
    'My Store'
  ).trim();

  const fallbackDefaults = getIndustryContentDefaults(industryId);
  const effectiveContentDefaults: Record<string, any> = {
    ...fallbackDefaults,
    ...(contentDefaults && typeof contentDefaults === 'object' ? contentDefaults : {})
  };

  const resolvedTitle = {
    en: resolvedStoreName,
    si: resolvedStoreName,
    ta: resolvedStoreName
  };

  const resolvedAddress = [businessProfile.address, businessProfile.city, businessProfile.country]
    .filter(Boolean)
    .join(', ');
  const resolvedContactEmail = String(businessProfile.contactEmail || currentConfig?.contactEmail || '').trim();
  const resolvedSupportEmail = String(storeSettings.supportEmail || resolvedContactEmail || currentConfig?.supportEmail || '').trim();
  const resolvedContactPhone = String(businessProfile.contactPhone || currentConfig?.contactPhone || '').trim();
  const resolvedCurrency = String(storeSettings.defaultCurrency || currentConfig?.currency || 'LKR').trim();
  const resolvedLanguage = String(storeSettings.defaultLanguage || currentConfig?.language || 'en').trim();
  const primaryPaymentMethod = String(paymentSetup.paymentMethod || currentConfig?.paymentMethod || 'bank_transfer').trim();

  const explicitPaymentConfig = paymentSetup.paymentConfig && typeof paymentSetup.paymentConfig === 'object'
    ? paymentSetup.paymentConfig
    : null;
  const resolvedPaymentConfig = explicitPaymentConfig
    ? {
        acceptCod: Boolean(explicitPaymentConfig.acceptCod),
        acceptBankTransfer: Boolean(explicitPaymentConfig.acceptBankTransfer),
        acceptCard: Boolean(explicitPaymentConfig.acceptCard)
      }
    : {
        acceptCod: primaryPaymentMethod === 'cod' || Boolean(paymentSetup.acceptCod),
        acceptBankTransfer: primaryPaymentMethod === 'bank_transfer' || Boolean(paymentSetup.acceptBankTransfer),
        acceptCard: primaryPaymentMethod === 'gateway' || primaryPaymentMethod === 'card' || Boolean(paymentSetup.acceptCard)
      };

  const draftBankAccounts = Array.isArray(paymentSetup.bankAccounts) && paymentSetup.bankAccounts.length > 0
    ? paymentSetup.bankAccounts.map((acc: any, idx: number) => ({
        id: String(acc?.id || `b-${idx + 1}`).trim(),
        bankName: String(acc?.bankName || '').trim(),
        branchName: String(acc?.branchName || '').trim(),
        accountNo: String(acc?.accountNo || acc?.accountNumber || '').trim(),
        holderName: String(acc?.holderName || acc?.accountHolder || businessProfile.businessName || resolvedStoreName).trim(),
        active: acc?.active !== false
      }))
    : null;

  const resolvedBankAccounts = draftBankAccounts
    ? draftBankAccounts
    : (paymentSetup.bankName || paymentSetup.accountHolder || paymentSetup.accountNumber)
      ? [
          {
            id: 'b-primary',
            bankName: String(paymentSetup.bankName || '').trim(),
            branchName: String(paymentSetup.branchName || '').trim(),
            accountNo: String(paymentSetup.accountNumber || '').trim(),
            holderName: String(paymentSetup.accountHolder || businessProfile.businessName || resolvedStoreName).trim(),
            active: true
          }
        ]
      : (Array.isArray(currentConfig?.bankAccounts) ? currentConfig.bankAccounts : []);

  const isCompleted = onboardingStatus === 'COMPLETED';
  const industryChanged = Boolean(currentConfig?.industry && currentConfig.industry !== industryId);

  const nextHeroTitle = (!preserveHeroWhenCustomized || industryChanged || !currentConfig?.heroTitle)
    ? (effectiveContentDefaults.heroTitle || effectiveContentDefaults.heroSlogan || currentConfig?.heroTitle)
    : currentConfig.heroTitle;
  const nextHeroSubtitle = (!preserveHeroWhenCustomized || industryChanged || !currentConfig?.heroSubtitle)
    ? (effectiveContentDefaults.heroSubtitle || effectiveContentDefaults.heroSubtext || currentConfig?.heroSubtitle)
    : currentConfig.heroSubtitle;

  return {
    ...currentConfig,
    ...((!preserveHeroWhenCustomized || industryChanged) ? effectiveContentDefaults : {}),
    title: resolvedTitle,
    storeName: resolvedStoreName,
    businessName: String(businessProfile.businessName || resolvedStoreName).trim(),
    contactEmail: resolvedContactEmail,
    email: resolvedContactEmail,
    supportEmail: resolvedSupportEmail,
    contactPhone: resolvedContactPhone,
    phone: resolvedContactPhone,
    contactAddress: resolvedAddress || String(businessProfile.address || '').trim(),
    address: String(businessProfile.address || resolvedAddress || '').trim(),
    city: String(businessProfile.city || currentConfig?.city || '').trim(),
    country: String(businessProfile.country || currentConfig?.country || 'Sri Lanka').trim(),
    currency: resolvedCurrency,
    defaultCurrency: resolvedCurrency,
    language: resolvedLanguage,
    defaultLanguage: resolvedLanguage,
    storefrontLanguage: resolvedLanguage,
    adminDefaultLanguage: resolvedLanguage,
    industry: industryId,
    industrySector: industryId,
    templateConfigured: isCompleted ? true : Boolean(currentConfig?.templateConfigured),
    onboardingStatus,
    storefrontSetupRequired: !isCompleted,
    heroTitle: nextHeroTitle,
    heroSubtitle: nextHeroSubtitle,
    aboutDescription: (!preserveHeroWhenCustomized || industryChanged || !currentConfig?.aboutDescription)
      ? (effectiveContentDefaults.aboutText || currentConfig?.aboutDescription)
      : currentConfig.aboutDescription,
    aboutImageUrl: (!preserveHeroWhenCustomized || industryChanged || !currentConfig?.aboutImageUrl)
      ? (effectiveContentDefaults.aboutImageUrl || effectiveContentDefaults.aboutImage || currentConfig?.aboutImageUrl)
      : currentConfig.aboutImageUrl,
    paymentMethod: primaryPaymentMethod,
    paymentConfig: resolvedPaymentConfig,
    enableCod: resolvedPaymentConfig.acceptCod,
    bankName: paymentSetup.bankName !== undefined ? String(paymentSetup.bankName || '') : (resolvedBankAccounts[0]?.bankName || currentConfig?.bankName || ''),
    accountHolder: paymentSetup.accountHolder !== undefined ? String(paymentSetup.accountHolder || '') : (resolvedBankAccounts[0]?.holderName || currentConfig?.accountHolder || ''),
    bankAccounts: resolvedBankAccounts
  };
}

export function mapStoreConfigToOnboardingDraft(storeConfig: Record<string, any> = {}, tenantRow?: any): Record<string, any> {
  const titleStr = typeof storeConfig?.title === 'object'
    ? (storeConfig.title.en || storeConfig.title.si || storeConfig.title.ta || '')
    : (storeConfig?.title || '');
  const resolvedStoreName = String(storeConfig?.storeName || titleStr || tenantRow?.name || '').trim();
  const resolvedBusinessName = String(storeConfig?.businessName || resolvedStoreName || tenantRow?.name || '').trim();
  const primaryBank = Array.isArray(storeConfig?.bankAccounts) && storeConfig.bankAccounts.length > 0
    ? storeConfig.bankAccounts[0]
    : null;

  return {
    businessProfile: {
      businessName: resolvedBusinessName,
      displayName: resolvedStoreName || resolvedBusinessName,
      contactEmail: String(storeConfig?.contactEmail || storeConfig?.email || '').trim(),
      contactPhone: String(storeConfig?.contactPhone || storeConfig?.phone || '').trim(),
      address: String(storeConfig?.address || storeConfig?.contactAddress || '').trim(),
      city: String(storeConfig?.city || '').trim(),
      country: String(storeConfig?.country || 'Sri Lanka').trim()
    },
    industrySelection: {
      industryId: String(storeConfig?.industry || storeConfig?.industrySector || 'spices_condiments').trim()
    },
    storeSettings: {
      storeName: resolvedStoreName,
      defaultCurrency: String(storeConfig?.defaultCurrency || storeConfig?.currency || 'LKR').trim(),
      defaultLanguage: String(storeConfig?.defaultLanguage || storeConfig?.language || 'en').trim(),
      supportEmail: String(storeConfig?.supportEmail || storeConfig?.contactEmail || storeConfig?.email || '').trim()
    },
    catalogReview: {
      confirmedReview: tenantRow?.onboarding_status === 'COMPLETED' ? true : Boolean(storeConfig?.templateConfigured)
    },
    paymentSetup: {
      paymentMethod: String(
        storeConfig?.paymentMethod ||
        (storeConfig?.paymentConfig?.acceptBankTransfer
          ? 'bank_transfer'
          : storeConfig?.paymentConfig?.acceptCod
            ? 'cod'
            : storeConfig?.paymentConfig?.acceptCard
              ? 'gateway'
              : 'bank_transfer')
      ).trim(),
      bankName: String(storeConfig?.bankName || primaryBank?.bankName || '').trim(),
      accountHolder: String(storeConfig?.accountHolder || primaryBank?.holderName || '').trim(),
      accountNumber: String(primaryBank?.accountNo || '').trim(),
      ...(storeConfig?.paymentConfig ? { paymentConfig: storeConfig.paymentConfig } : {})
    }
  };
}

export function computeChangedConfigFields(previousCfg: Record<string, any>, nextCfg: Record<string, any>): ConfigChangedField[] {
  const watchedFields = [
    'businessName',
    'storeName',
    'contactEmail',
    'supportEmail',
    'contactPhone',
    'contactAddress',
    'address',
    'city',
    'country',
    'currency',
    'language',
    'industry',
    'paymentMethod',
    'paymentConfig',
    'bankName',
    'accountHolder',
    'bankAccounts'
  ];

  const changed: ConfigChangedField[] = [];
  for (const field of watchedFields) {
    const prevVal = previousCfg?.[field] ?? null;
    const nextVal = nextCfg?.[field] ?? null;
    if (JSON.stringify(prevVal) !== JSON.stringify(nextVal)) {
      changed.push({ field, previous: prevVal, next: nextVal });
    }
  }
  return changed;
}
