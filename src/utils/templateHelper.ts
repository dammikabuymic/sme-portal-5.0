import { StoreDatabase } from '../types';
import { getIndustryProfile, registerRuntimeIndustryTemplates } from '../data/industryProfiles';
import { getIndustryContentDefaults } from '../data/industry-profiles/industryContentDefaults';
import { buildIndustryTemplateSettings } from './industrySync';
import { TEMPLATE_DEFAULT_PALETTES } from './theme/templatePalettes';
import { normalizeConfigLocalization } from './configLocalizationNormalizer';
import { getIndustryFooterDefaults, reconcileIndustryConfigDefaults, stripTemplateSettingsAliases } from './industry/industryFooterDefaults';
import {
  DEFAULT_TEMPLATE_ID,
  BUILTIN_TEMPLATE_IDS,
  TEMPLATE_ALIAS_MAP,
  registerRuntimeSiteTemplates,
  resolveCanonicalTemplateId,
  resolveTemplateRenderArchetype
} from './theme/templateResolution';
import {
  DEFAULT_HOME_VIEWPORTS,
  normalizeProductGridColumnsConfig
} from './storefrontLayoutConfig';

export {
  DEFAULT_TEMPLATE_ID,
  BUILTIN_TEMPLATE_IDS,
  TEMPLATE_ALIAS_MAP,
  registerRuntimeSiteTemplates,
  resolveCanonicalTemplateId,
  resolveTemplateRenderArchetype
};

export function ensureTemplateSettings(db: StoreDatabase): StoreDatabase {
  if (!db) {
    db = {
      id: 'default',
      categories: [],
      products: [],
      orders: [],
      customers: [],
      coupons: [],
      staff: [],
      districts: [],
      couriers: [],
      pickupLocations: [],
      auditLogs: [],
      glossary: [],
      systemConfiguration: [],
      config: {} as any
    } as any;
  }

  if (!db.config) {
    db.config = {} as any;
  }

  if (!Array.isArray(db.systemConfiguration)) {
    db.systemConfiguration = [];
  }
  const sysConfig = db.systemConfiguration;

  registerRuntimeIndustryTemplates(db.industryTemplates);
  registerRuntimeSiteTemplates(db.siteTemplates);

  const sysIndustry = sysConfig.find(
    (item: any) => item.config_key === 'industry' || item.config_key === 'industry_sector'
  )?.config_value;
  if (!db.config.industry && sysIndustry) {
    db.config.industry = sysIndustry;
    db.config.industrySector = sysIndustry;
  }

  const activeIndustryId = db.config?.industry || db.config?.industrySector || 'spices_condiments';
  const profile = getIndustryProfile(activeIndustryId);
  const defaults = getIndustryContentDefaults(profile.id);
  const footerDefaults = getIndustryFooterDefaults(profile.id, db.config.title || defaults.title, db.config.trustPillars || defaults.trustPillars);
  const industryTemplateSettings: Record<string, any> = buildIndustryTemplateSettings(profile, defaults, db.config.templateSettings, db.siteTemplates);

  const cfg: any = db.config;
  const hasVal = (v: any): boolean => {
    if (v === undefined || v === null) return false;
    if (typeof v === 'string') return v.trim().length > 0;
    if (typeof v === 'object') return Boolean((v.en || v.si || v.ta || '').trim());
    return true;
  };
  const setIfMissing = (key: string, val: any) => {
    if (!hasVal(cfg[key]) && val !== undefined) {
      cfg[key] = typeof val === 'object' && val !== null ? JSON.parse(JSON.stringify(val)) : val;
    }
  };

  setIfMissing('industry', profile.id);
  setIfMissing('industrySector', profile.id);
  setIfMissing('defaultUnit', profile.defaultUnit || '100g Pack');
  setIfMissing('workflowType', profile.workflowType || 'ecommerce');
  setIfMissing('title', defaults.title);
  setIfMissing('siteName', defaults.title?.en || profile.name?.en || 'OmniStore');
  setIfMissing('tagline', defaults.tagline);
  setIfMissing('description', defaults.description);

  setIfMissing('heroBadge', defaults.heroBadge);
  setIfMissing('heroSlogan', defaults.heroSlogan);
  setIfMissing('heroSubtext', defaults.heroSubtext);
  setIfMissing('heroBannerImage', defaults.heroBannerImage);
  setIfMissing('heroBtnPrimary', defaults.heroBtnPrimary);
  setIfMissing('heroBtnSecondary', defaults.heroBtnSecondary);

  setIfMissing('homePromoBannerTag', defaults.homePromoBannerTag);
  setIfMissing('homePromoBannerTitle', defaults.homePromoBannerTitle);
  setIfMissing('homePromoBannerSubtitle', defaults.homePromoBannerSubtitle);
  setIfMissing('homePromoBannerBtnText', defaults.homePromoBannerBtnText);
  setIfMissing('homePromoBannerImg', defaults.homePromoBannerImg);

  if (!Array.isArray(cfg.trustPillars) || cfg.trustPillars.length === 0) {
    cfg.trustPillars = JSON.parse(JSON.stringify(defaults.trustPillars || []));
  }

  setIfMissing('aboutTitle', defaults.aboutTitle);
  setIfMissing('aboutPageTag', defaults.aboutPageTag);
  setIfMissing('aboutFocusDesc', defaults.aboutFocusDesc);
  setIfMissing('aboutText', defaults.aboutText);
  setIfMissing('aboutImage', defaults.aboutImage);
  setIfMissing('aboutImageUrl', cfg.aboutImage || defaults.aboutImage);
  setIfMissing('aboutAward1Title', defaults.aboutAward1Title);
  setIfMissing('aboutAward1Desc', defaults.aboutAward1Desc);
  setIfMissing('aboutAward2Title', defaults.aboutAward2Title);
  setIfMissing('aboutAward2Desc', defaults.aboutAward2Desc);

  setIfMissing('contactWelcomeTag', defaults.contactWelcomeTag);
  setIfMissing('contactGreetingTitle', defaults.contactGreetingTitle);
  setIfMissing('contactGreetingDesc', defaults.contactGreetingDesc);
  setIfMissing('contactOfficeTitle', footerDefaults.contactOfficeTitle);
  setIfMissing('contactMapTitle', footerDefaults.contactMapTitle);
  setIfMissing('contactAddress', defaults.contactAddress);
  setIfMissing('address', defaults.contactAddress);
  setIfMissing('contactPhone', defaults.contactPhone);
  setIfMissing('phone', defaults.contactPhone);
  setIfMissing('contactEmail', defaults.contactEmail);
  setIfMissing('email', defaults.contactEmail);
  setIfMissing('contactHours', defaults.contactHours);
  setIfMissing('workingHours', defaults.contactHours);

  if (cfg.homePromoBannerEnabled === undefined) cfg.homePromoBannerEnabled = true;
  if (cfg.latestProductsEnabled === undefined) cfg.latestProductsEnabled = true;
  if (cfg.featuredProductsEnabled === undefined) cfg.featuredProductsEnabled = true;
  if (cfg.testimonialsEnabled === undefined) cfg.testimonialsEnabled = true;
  if (cfg.shopSubmenuEnabled === undefined) cfg.shopSubmenuEnabled = true;
  if (cfg.shippingFirstKgCharge === undefined) cfg.shippingFirstKgCharge = 350;
  if (cfg.shippingAdditionalKgCharge === undefined) cfg.shippingAdditionalKgCharge = 150;

  if (!Array.isArray(cfg.menuManager) || cfg.menuManager.length === 0) {
    cfg.menuManager = [
      { id: 'home', name: { en: 'Home', si: 'මුල් පිටුව', ta: 'முகப்பு' }, enabled: true },
      { id: 'shop', name: { en: 'Shop', si: 'කඩය', ta: 'கடை' }, enabled: true, showCategories: true, selectedCategories: [] },
      { id: 'about', name: { en: 'About Us', si: 'අප ගැන', ta: 'எங்களைப் பற்றி' }, enabled: true },
      { id: 'contact', name: { en: 'Contact', si: 'සම්බන්ධ වන්න', ta: 'தொடர்பு கொள்ள' }, enabled: true }
    ];
  }

  const defaultSections = {
    home: {
      hero: true,
      trustPillars: true,
      categories: true,
      shoppingHub: true,
      promoBanner: true,
      latestProducts: true,
      brandStory: true,
      glossary: true,
      testimonials: true,
      newsletter: true,
      recentOrdersPopup: true
    },
    shop: { hero: true, filters: true, products: true },
    about: { header: true, story: true, values: true, image: true },
    contact: { header: true, officeInfo: true, map: true, form: true }
  };
  const existingSections = cfg.pageSections || {};
  const existingHomeViewports = existingSections.homeViewports || {};
  cfg.pageSections = {
    home: { ...defaultSections.home, ...(existingSections.home || {}) },
    homeViewports: {
      mobile: { ...DEFAULT_HOME_VIEWPORTS.mobile, ...(existingHomeViewports.mobile || {}) },
      tablet: { ...DEFAULT_HOME_VIEWPORTS.tablet, ...(existingHomeViewports.tablet || {}) },
      desktop: { ...DEFAULT_HOME_VIEWPORTS.desktop, ...(existingHomeViewports.desktop || {}) }
    },
    productGridColumns: normalizeProductGridColumnsConfig(existingSections.productGridColumns),
    shop: { ...defaultSections.shop, ...(existingSections.shop || {}) },
    about: { ...defaultSections.about, ...(existingSections.about || {}) },
    contact: { ...defaultSections.contact, ...(existingSections.contact || {}) }
  };

  if (!Array.isArray(db.products)) db.products = [];
  if (!Array.isArray(db.categories)) db.categories = [];

  if (!db.config.templateSettings) {
    db.config.templateSettings = industryTemplateSettings;
  } else {
    for (const [tmplId, tmplDef] of Object.entries(industryTemplateSettings)) {
      if (!db.config.templateSettings[tmplId]) {
        db.config.templateSettings[tmplId] = JSON.parse(JSON.stringify(tmplDef));
      }
    }
  }

  for (const [canonicalKey, pair] of Object.entries(TEMPLATE_DEFAULT_PALETTES)) {
    if (!db.config.templateSettings[canonicalKey]) {
      db.config.templateSettings[canonicalKey] = JSON.parse(JSON.stringify(industryTemplateSettings[canonicalKey] || pair));
    }
    const targetSet = db.config.templateSettings[canonicalKey] as any;
    if (!targetSet.lightPalette) {
      targetSet.lightPalette = { ...pair.light };
    }
    if (!targetSet.darkPalette) {
      targetSet.darkPalette = { ...pair.dark };
    }
  }

  const sysTheme = sysConfig.find(
    (item: any) => item.config_key === 'layout_template' || item.config_key === 'active_theme'
  )?.config_value;
  const sysConfiguredVal = sysConfig.find(
    (item: any) => item.config_key === 'template_configured'
  )?.config_value;
  const userSelectedTemplate = (db.siteTemplates || []).find((t: any) => t.is_user_selected);
  const activeSiteTemplate = (db.siteTemplates || []).find((t: any) => t.is_active);
  const candidateLayout =
    userSelectedTemplate?.template_id ||
    sysTheme ||
    activeSiteTemplate?.template_id ||
    db.config.layoutTemplate ||
    db.config.activeThemeLayout;
  const canonicalCandidate = candidateLayout ? resolveCanonicalTemplateId(candidateLayout, db.siteTemplates) : DEFAULT_TEMPLATE_ID;

  let isTemplateConfigured: boolean;
  if (db.config.templateConfigured === true || sysConfiguredVal === 'true' || Boolean(userSelectedTemplate)) {
    isTemplateConfigured = true;
  } else if (sysConfiguredVal === 'false' || db.config.templateConfigured === false) {
    // Allow explicit flag 'false' unless a non-default template is actively forced in systemConfiguration
    isTemplateConfigured = Boolean(sysTheme && resolveCanonicalTemplateId(sysTheme, db.siteTemplates) !== DEFAULT_TEMPLATE_ID && sysConfiguredVal !== 'false');
  } else {
    // Legacy state without explicit flag: non-default active template counts as configured
    isTemplateConfigured = canonicalCandidate !== DEFAULT_TEMPLATE_ID;
  }

  const finalTemplate = isTemplateConfigured ? canonicalCandidate : DEFAULT_TEMPLATE_ID;
  db.config.templateConfigured = isTemplateConfigured;
  db.config.layoutTemplate = finalTemplate;
  db.config.activeThemeLayout = finalTemplate;

  [
    { key: 'layout_template', val: finalTemplate },
    { key: 'active_theme', val: finalTemplate },
    { key: 'template_configured', val: isTemplateConfigured ? 'true' : 'false' }
  ].forEach(({ key, val }) => {
    const idx = sysConfig.findIndex((item: any) => item.config_key === key);
    if (idx >= 0) {
      sysConfig[idx].config_value = val;
    } else {
      sysConfig.push({
        config_key: key,
        config_value: val,
        last_updated: new Date().toISOString()
      });
    }
  });

  const resolvedLayout = finalTemplate;
  const activeSettings = db.config.templateSettings?.[resolvedLayout];

  let resolvedThemeMode: 'light' | 'dark' = 'light';
  if (db.config.themeMode === 'light' || db.config.themeMode === 'dark') {
    resolvedThemeMode = db.config.themeMode;
  } else {
    const sysThemeMode = sysConfig.find((item: any) => item.config_key === 'theme_mode')?.config_value;
    if (sysThemeMode === 'light' || sysThemeMode === 'dark') {
      resolvedThemeMode = sysThemeMode;
    } else if (activeSettings?.themeMode === 'light' || activeSettings?.themeMode === 'dark') {
      resolvedThemeMode = activeSettings.themeMode;
    }
  }
  db.config.themeMode = resolvedThemeMode;

  const modeIdx = sysConfig.findIndex((item: any) => item.config_key === 'theme_mode');
  if (modeIdx >= 0) {
    sysConfig[modeIdx].config_value = resolvedThemeMode;
  } else {
    sysConfig.push({
      config_key: 'theme_mode',
      config_value: resolvedThemeMode,
      last_updated: new Date().toISOString()
    });
  }

  if (activeSettings) {
    activeSettings.themeMode = resolvedThemeMode;
    if (activeSettings.primaryColor && !db.config.primaryColor) db.config.primaryColor = activeSettings.primaryColor;
    if (activeSettings.secondaryColor && !db.config.secondaryColor) db.config.secondaryColor = activeSettings.secondaryColor;
    if (activeSettings.fontStyle && !db.config.fontStyle) db.config.fontStyle = activeSettings.fontStyle;
    if (activeSettings.promoBannerBg && !db.config.promoBannerBg) db.config.promoBannerBg = activeSettings.promoBannerBg;
    if (activeSettings.promoBannerTextColor && !db.config.promoBannerTextColor) db.config.promoBannerTextColor = activeSettings.promoBannerTextColor;
  }

  db.config = stripTemplateSettingsAliases(db.config);

  if (!db.translationGlossary) db.translationGlossary = [];
  if (!db.translationCache) db.translationCache = [];
  if (!db.staticTranslations) db.staticTranslations = [];

  if (!Array.isArray(db.orders)) db.orders = [];
  if (!Array.isArray(db.customers)) db.customers = [];
  if (!Array.isArray(db.staff)) db.staff = [];
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  if (!Array.isArray(db.districts)) db.districts = [];
  if (!Array.isArray(db.couriers)) db.couriers = [];
  if (!Array.isArray(db.pickupLocations)) db.pickupLocations = [];
  if (!Array.isArray((db as any).promotions)) (db as any).promotions = [];
  if (!Array.isArray((db as any).reviews)) (db as any).reviews = [];
  if (!Array.isArray(db.returnRequests)) db.returnRequests = [];
  if (!Array.isArray(db.inquiries)) db.inquiries = [];
  if (!Array.isArray(db.defectiveStockLogs)) db.defectiveStockLogs = [];

  if (!db.config.bankAccounts) db.config.bankAccounts = [];
  if (!db.config.uploadedImages) db.config.uploadedImages = [];

  if (!db.config.securitySettings) {
    db.config.securitySettings = {
      sessionTimeoutMinutes: 30,
      restrictConcurrentSessions: true,
      maxConcurrentSessions: 1,
      enforceIpBinding: false,
      minPasswordLength: 8,
      maxFailedLoginAttempts: 5
    };
  }

  if (!db.config.featureLimits) {
    db.config.featureLimits = {
      products: 100,
      categories: 20,
      bankAccounts: 5,
      pickupLocations: 5,
      deliveryDistricts: 25,
      couriers: 10,
      adminUsers: 10,
      banners: 1
    };
  } else if (db.config.featureLimits.banners === undefined) {
    db.config.featureLimits.banners = 1;
  }

  reconcileIndustryConfigDefaults(db.config);
  normalizeConfigLocalization(db.config);

  return db;
}
