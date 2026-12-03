import {
  Category,
  Config,
  ConfigPreloaderConfig,
  ConfigPreloaderMessage,
  PreloaderTransitionStyle,
  PreloaderVisualStyle,
  Product,
  StoreDatabase
} from '../types';
import { getIndustryProfile } from '../data/industryProfiles';

export const PRELOADER_SNAPSHOT_STORAGE_KEY = 'ceylon_organics_preloader_snapshot_v1';

export interface PreloaderArtworkPreset {
  id: string;
  label: string;
  url: string;
}

export const PRELOADER_ARTWORK_PRESETS: PreloaderArtworkPreset[] = [
  {
    id: 'art-spice-harvest',
    label: 'Ceylon Spice Harvest',
    url: '/images/preloader/preloader-spice-harvest.jpg'
  },
  {
    id: 'art-tea-estates',
    label: 'Highland Tea Estates',
    url: '/images/preloader/preloader-tea-estates.jpg'
  },
  {
    id: 'art-botanical-oils',
    label: 'Botanical Apothecary',
    url: '/images/preloader/preloader-botanical-oils.jpg'
  }
];

export interface PreloaderPortfolioHighlight {
  id: string;
  name: string;
  categoryId?: string;
}

export interface PreloaderRenderMessage {
  id: string;
  kicker: string;
  headline: string;
  subtext: string;
  ctaLabel: string;
  imageUrl: string | null;
  targetCategoryId?: string;
}

export interface PreloaderSnapshot {
  v: 1;
  enabled: boolean;
  showBrandLogo: boolean;
  showPortfolioChips: boolean;
  showSlideIndicators: boolean;
  allowSkip: boolean;
  visualStyle: PreloaderVisualStyle;
  transitionStyle: PreloaderTransitionStyle;
  rotationIntervalMs: number;
  minHoldMs: number;
  businessName: string;
  industryName: string;
  tagline: string;
  logoUrl: string | null;
  heroFallbackImage: string | null;
  primaryColor: string;
  portfolioItems: PreloaderPortfolioHighlight[];
  messages: PreloaderRenderMessage[];
  updatedAt: string;
}

export function resolveLocalizedText(val: any, lang: 'en' | 'si' | 'ta' = 'en'): string {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object') {
    const pick = val[lang] || val.en || val.si || val.ta || '';
    return typeof pick === 'string' ? pick.trim() : '';
  }
  return '';
}

export function sanitizePreloaderText(val: any, maxLen = 180): string {
  const raw = typeof val === 'string' ? val : resolveLocalizedText(val, 'en');
  if (!raw) return '';
  const cleaned = raw
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(0, maxLen - 1)).trimEnd()}…`;
}

export function sanitizePreloaderLogoUrl(url: any): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 1024) return null;
  if (trimmed === 'null' || trimmed === 'undefined' || trimmed === '[object Object]') return null;
  // Block any dangerous URI scheme; allow relative paths, http(s), or safe raster data URIs
  if (/^\/[^/]/.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed)) return trimmed;
  return null;
}

export const sanitizePreloaderImageUrl = sanitizePreloaderLogoUrl;

function normalizeVisualStyle(val: any): PreloaderVisualStyle {
  if (val === 'cinematic-backdrop' || val === 'minimal-spotlight' || val === 'editorial-split') {
    return val;
  }
  return 'editorial-split';
}

function normalizeTransitionStyle(val: any): PreloaderTransitionStyle {
  if (val === 'crossfade' || val === 'ken-burns' || val === 'slide-fade') {
    return val;
  }
  return 'slide-fade';
}

function resolveBusinessName(config?: Partial<Config> | null, lang: 'en' | 'si' | 'ta' = 'en'): string {
  return (
    sanitizePreloaderText(resolveLocalizedText(config?.title, lang), 70) ||
    sanitizePreloaderText(config?.storeName, 70) ||
    sanitizePreloaderText(config?.businessName, 70) ||
    'Our Storefront'
  );
}

function resolveCatalogVisualPool(db?: Partial<StoreDatabase> | null): string[] {
  const pool: string[] = [];
  const pushUnique = (raw: any) => {
    const clean = sanitizePreloaderImageUrl(raw);
    if (clean && !pool.includes(clean)) {
      pool.push(clean);
    }
  };

  const config = db?.config as any;
  pushUnique(config?.heroImage);
  pushUnique(config?.aboutImage);

  const categories = Array.isArray(db?.categories) ? (db!.categories as any[]) : [];
  for (const cat of categories) {
    if (cat && cat.isActive !== false && cat.active !== false) {
      pushUnique(cat.image || cat.imageUrl || cat.bannerUrl);
    }
  }

  const products = Array.isArray(db?.products) ? (db!.products as any[]) : [];
  for (const prod of products) {
    if (prod && prod.isActive !== false && prod.active !== false) {
      pushUnique(prod.image || prod.imageUrl);
      if (Array.isArray(prod.images) && prod.images[0]) {
        pushUnique(prod.images[0]);
      }
    }
  }

  const uploaded = Array.isArray(config?.uploadedImages) ? config.uploadedImages : [];
  for (const img of uploaded) {
    pushUnique(img?.url);
  }

  for (const preset of PRELOADER_ARTWORK_PRESETS) {
    pushUnique(preset.url);
  }

  return pool;
}

export function resolveSlideImageUrl(
  explicitUrl: any,
  db?: Partial<StoreDatabase> | null,
  targetCategoryId?: string,
  slideIndex = 0
): string {
  const cleanedExplicit = sanitizePreloaderImageUrl(explicitUrl);
  if (cleanedExplicit) return cleanedExplicit;

  if (targetCategoryId && db) {
    const categories = Array.isArray(db.categories) ? (db.categories as any[]) : [];
    const matchedCat = categories.find((c) => c && String(c.id) === String(targetCategoryId));
    const catImg = sanitizePreloaderImageUrl(matchedCat?.image || matchedCat?.imageUrl);
    if (catImg) return catImg;

    const products = Array.isArray(db.products) ? (db.products as any[]) : [];
    const matchedProd = products.find(
      (p) => p && p.isActive !== false && p.active !== false && String(p.categoryId) === String(targetCategoryId) && (p.image || p.imageUrl)
    );
    const prodImg = sanitizePreloaderImageUrl(matchedProd?.image || matchedProd?.imageUrl);
    if (prodImg) return prodImg;
  }

  const pool = resolveCatalogVisualPool(db);
  if (pool.length > 0) {
    return pool[slideIndex % pool.length];
  }
  return PRELOADER_ARTWORK_PRESETS[slideIndex % PRELOADER_ARTWORK_PRESETS.length].url;
}

function resolvePortfolioHighlights(
  db?: Partial<StoreDatabase> | null,
  lang: 'en' | 'si' | 'ta' = 'en'
): PreloaderPortfolioHighlight[] {
  const categories = Array.isArray(db?.categories) ? (db!.categories as Category[]) : [];
  const products = Array.isArray(db?.products) ? (db!.products as Product[]) : [];

  const activeCategories = categories
    .filter((c) => c && (c as any).isActive !== false && (c as any).active !== false)
    .slice(0, 4);

  if (activeCategories.length >= 2) {
    return activeCategories
      .map((cat) => ({
        id: String(cat.id || ''),
        name: sanitizePreloaderText(resolveLocalizedText(cat.name, lang), 42),
        categoryId: String(cat.id || '')
      }))
      .filter((item) => item.name.length > 0);
  }

  const activeProducts = products
    .filter((p) => p && (p as any).isActive !== false && (p as any).active !== false)
    .slice(0, 4);

  if (activeProducts.length > 0) {
    return activeProducts
      .map((prod) => ({
        id: String(prod.id || ''),
        name: sanitizePreloaderText(resolveLocalizedText(prod.name, lang), 42),
        categoryId: prod.categoryId ? String(prod.categoryId) : undefined
      }))
      .filter((item) => item.name.length > 0);
  }

  const profile = getIndustryProfile(db?.config?.industry);
  const profileCats = Array.isArray(profile?.sampleCategories) ? profile.sampleCategories.slice(0, 4) : [];
  return profileCats
    .map((cat: any, idx: number) => ({
      id: String(cat.id || `cat-${idx}`),
      name: sanitizePreloaderText(resolveLocalizedText(cat.name, lang), 42),
      categoryId: String(cat.id || '')
    }))
    .filter((item: PreloaderPortfolioHighlight) => item.name.length > 0);
}

export function buildDefaultPreloaderMessages(
  db?: Partial<StoreDatabase> | null,
  lang: 'en' | 'si' | 'ta' = 'en'
): ConfigPreloaderMessage[] {
  const config = db?.config;
  const businessName = resolveBusinessName(config, lang);
  const industryProfile = getIndustryProfile(config?.industry);
  const industryName =
    sanitizePreloaderText(resolveLocalizedText(industryProfile?.name, lang), 60) ||
    'Curated Collection';
  const tagline =
    sanitizePreloaderText(resolveLocalizedText(config?.tagline, lang), 120) ||
    sanitizePreloaderText(resolveLocalizedText(industryProfile?.heroSlogan || industryProfile?.heroSubtext, lang), 120) ||
    `Rare craft and signature quality—now unveiling from ${businessName}.`;

  const portfolio = resolvePortfolioHighlights(db, lang);
  const firstPortfolioCat = portfolio[0]?.categoryId;
  const secondPortfolioCat = portfolio[1]?.categoryId;

  const activeCoupons = Array.isArray(db?.coupons)
    ? db!.coupons.filter((c) => c && (c as any).active !== false && (c as any).isActive !== false)
    : [];
  const topCoupon = activeCoupons[0];
  const promoHeadline = config?.homePromoBannerEnabled
    ? sanitizePreloaderText(resolveLocalizedText(config?.homePromoBannerTitle, lang), 72)
    : '';
  const promoSub = config?.homePromoBannerEnabled
    ? sanitizePreloaderText(resolveLocalizedText(config?.homePromoBannerSubtitle, lang), 130)
    : sanitizePreloaderText(config?.promoBannerText, 130);

  const firstPillar = Array.isArray(config?.trustPillars) ? config!.trustPillars[0] : undefined;
  const trustHeadline =
    sanitizePreloaderText(resolveLocalizedText(firstPillar?.title, lang), 72) ||
    `Pure Origin. Unmistakable Craft.`;
  const trustSub =
    sanitizePreloaderText(resolveLocalizedText(firstPillar?.desc, lang), 130) ||
    (config?.deliveryTimeframe
      ? `Thoughtfully packed and dispatched within ${sanitizePreloaderText(config.deliveryTimeframe, 45)}.`
      : `Small-batch sourcing curated fresh for your table and home.`);

  const visualPool = resolveCatalogVisualPool(db);
  const pickVisual = (idx: number, catId?: string) =>
    resolveSlideImageUrl(undefined, db, catId, idx) || visualPool[idx % visualPool.length];

  const messages: ConfigPreloaderMessage[] = [
    {
      id: 'preloader-msg-brand',
      kicker: industryName,
      headline: `Discover ${businessName}`,
      subtext: tagline,
      ctaLabel: `Explore ${businessName}`,
      imageUrl: pickVisual(0),
      enabled: true,
      order: 1
    },
    {
      id: 'preloader-msg-portfolio',
      kicker: 'Inside This Season',
      headline:
        portfolio.length >= 2
          ? `${portfolio[0].name} & ${portfolio[1].name}`
          : `Signature ${industryName} Selection`,
      subtext: `Handpicked releases and limited small-batch editions await just ahead.`,
      ctaLabel: portfolio[0] ? `See ${portfolio[0].name}` : 'View Collection',
      imageUrl: pickVisual(1, firstPortfolioCat),
      targetCategoryId: firstPortfolioCat || undefined,
      enabled: true,
      order: 2
    },
    {
      id: 'preloader-msg-offer',
      kicker: topCoupon ? `Member Privilege · ${sanitizePreloaderText(topCoupon.code, 24)}` : 'Curated Highlight',
      headline:
        promoHeadline ||
        (topCoupon
          ? `A Special Welcome Reward Inside`
          : `Designed to Inspire Every Visit`),
      subtext:
        promoSub ||
        (topCoupon
          ? `Reveal your collection and use code ${sanitizePreloaderText(topCoupon.code, 24)} at checkout.`
          : `Explore limited batches, seasonal pairings, and hand-selected favorites.`),
      ctaLabel: 'Unlock Highlights',
      imageUrl: pickVisual(2, secondPortfolioCat),
      enabled: true,
      order: 3
    },
    {
      id: 'preloader-msg-trust',
      kicker: 'Craft & Provenance',
      headline: trustHeadline,
      subtext: trustSub,
      ctaLabel: 'Step Inside',
      imageUrl: pickVisual(3),
      enabled: true,
      order: 4
    }
  ];

  return messages;
}

export function resolvePreloaderConfig(
  db?: Partial<StoreDatabase> | null,
  lang: 'en' | 'si' | 'ta' = 'en'
): ConfigPreloaderConfig {
  const saved = db?.config?.preloaderConfig;
  const fallbackMessages = buildDefaultPreloaderMessages(db, lang);

  if (!saved) {
    return {
      enabled: true,
      showBrandLogo: true,
      showPortfolioChips: false,
      showSlideIndicators: true,
      allowSkip: true,
      visualStyle: 'editorial-split',
      transitionStyle: 'slide-fade',
      rotationIntervalMs: 2600,
      minHoldMs: 0,
      messages: fallbackMessages
    };
  }

  const savedMessages = Array.isArray(saved.messages) && saved.messages.length > 0
    ? saved.messages
    : fallbackMessages;

  const rotationRaw = Number(saved.rotationIntervalMs);
  const holdRaw = Number(saved.minHoldMs);

  return {
    enabled: saved.enabled !== false,
    showBrandLogo: saved.showBrandLogo !== false,
    showPortfolioChips: saved.showPortfolioChips === true,
    showSlideIndicators: saved.showSlideIndicators !== false,
    allowSkip: saved.allowSkip !== false,
    visualStyle: normalizeVisualStyle(saved.visualStyle),
    transitionStyle: normalizeTransitionStyle(saved.transitionStyle),
    rotationIntervalMs: Number.isFinite(rotationRaw)
      ? Math.max(1500, Math.min(8000, rotationRaw))
      : 2600,
    minHoldMs: Number.isFinite(holdRaw) ? Math.max(0, Math.min(4000, holdRaw)) : 0,
    messages: savedMessages.map((msg, idx) => ({
      ...msg,
      id: msg.id || `preloader-msg-${idx + 1}`,
      imageUrl: sanitizePreloaderImageUrl(msg.imageUrl) || fallbackMessages[idx % fallbackMessages.length]?.imageUrl,
      enabled: msg.enabled !== false,
      order: typeof msg.order === 'number' ? msg.order : idx + 1
    })),
    updatedAt: saved.updatedAt
  };
}

export function buildPreloaderSnapshot(
  db?: Partial<StoreDatabase> | null,
  lang: 'en' | 'si' | 'ta' = 'en'
): PreloaderSnapshot {
  const resolved = resolvePreloaderConfig(db, lang);
  const config = db?.config;
  const businessName = resolveBusinessName(config, lang);
  const industryProfile = getIndustryProfile(config?.industry);
  const industryName =
    sanitizePreloaderText(resolveLocalizedText(industryProfile?.name, lang), 60) ||
    'Curated Storefront';
  const tagline =
    sanitizePreloaderText(resolveLocalizedText(config?.tagline, lang), 140) ||
    sanitizePreloaderText(resolveLocalizedText(industryProfile?.heroSlogan || industryProfile?.heroSubtext, lang), 140) ||
    '';

  const activeMessages = [...resolved.messages]
    .filter((m) => m.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, 6)
    .map((m, idx) => ({
      id: sanitizePreloaderText(m.id, 48) || `msg-${idx + 1}`,
      kicker: sanitizePreloaderText(resolveLocalizedText(m.kicker, lang), 48),
      headline: sanitizePreloaderText(resolveLocalizedText(m.headline, lang), 95),
      subtext: sanitizePreloaderText(resolveLocalizedText(m.subtext, lang), 180),
      ctaLabel: sanitizePreloaderText(resolveLocalizedText(m.ctaLabel, lang), 40) || 'Explore Store',
      imageUrl: resolveSlideImageUrl(m.imageUrl, db, m.targetCategoryId, idx),
      targetCategoryId: m.targetCategoryId ? sanitizePreloaderText(m.targetCategoryId, 64) : undefined
    }))
    .filter((m) => m.headline.length > 0 || m.subtext.length > 0);

  const fallbackMessages = buildDefaultPreloaderMessages(db, lang).map((m, idx) => ({
    id: m.id,
    kicker: sanitizePreloaderText(resolveLocalizedText(m.kicker, lang), 48),
    headline: sanitizePreloaderText(resolveLocalizedText(m.headline, lang), 95),
    subtext: sanitizePreloaderText(resolveLocalizedText(m.subtext, lang), 180),
    ctaLabel: sanitizePreloaderText(resolveLocalizedText(m.ctaLabel, lang), 40) || 'Explore Store',
    imageUrl: resolveSlideImageUrl(m.imageUrl, db, m.targetCategoryId, idx),
    targetCategoryId: m.targetCategoryId
  }));

  const primaryRaw = typeof config?.primaryColor === 'string' ? config.primaryColor.trim() : '';
  const safePrimary = /^#[0-9a-f]{3,8}$/i.test(primaryRaw) ? primaryRaw : '#047857';
  const finalMessages = activeMessages.length > 0 ? activeMessages : fallbackMessages;

  return {
    v: 1,
    enabled: resolved.enabled,
    showBrandLogo: resolved.showBrandLogo,
    showPortfolioChips: resolved.showPortfolioChips,
    showSlideIndicators: resolved.showSlideIndicators !== false,
    allowSkip: resolved.allowSkip,
    visualStyle: normalizeVisualStyle(resolved.visualStyle),
    transitionStyle: normalizeTransitionStyle(resolved.transitionStyle),
    rotationIntervalMs: resolved.rotationIntervalMs,
    minHoldMs: resolved.minHoldMs,
    businessName,
    industryName,
    tagline,
    logoUrl: resolved.showBrandLogo ? sanitizePreloaderLogoUrl(config?.logoUrl) : null,
    heroFallbackImage: finalMessages[0]?.imageUrl || PRELOADER_ARTWORK_PRESETS[0].url,
    primaryColor: safePrimary,
    portfolioItems: resolved.showPortfolioChips ? resolvePortfolioHighlights(db, lang).slice(0, 4) : [],
    messages: finalMessages,
    updatedAt: resolved.updatedAt || new Date().toISOString()
  };
}

export function syncPreloaderSnapshotToStorage(
  db?: Partial<StoreDatabase> | null,
  lang: 'en' | 'si' | 'ta' = 'en'
): PreloaderSnapshot | null {
  if (typeof window === 'undefined' || !db?.config) return null;
  try {
    const snapshot = buildPreloaderSnapshot(db, lang);
    localStorage.setItem(PRELOADER_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}

export function readPreloaderSnapshotFromStorage(): PreloaderSnapshot {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(PRELOADER_SNAPSHOT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1 && Array.isArray(parsed.messages)) {
          const sanitizedMsgs: PreloaderRenderMessage[] = parsed.messages
            .slice(0, 6)
            .map((m: any, idx: number) => ({
              id: sanitizePreloaderText(m?.id, 48) || `msg-${idx}`,
              kicker: sanitizePreloaderText(m?.kicker, 48),
              headline: sanitizePreloaderText(m?.headline, 95),
              subtext: sanitizePreloaderText(m?.subtext, 180),
              ctaLabel: sanitizePreloaderText(m?.ctaLabel, 40) || 'Explore Store',
              imageUrl:
                sanitizePreloaderImageUrl(m?.imageUrl) ||
                PRELOADER_ARTWORK_PRESETS[idx % PRELOADER_ARTWORK_PRESETS.length].url,
              targetCategoryId: m?.targetCategoryId
                ? sanitizePreloaderText(m.targetCategoryId, 64)
                : undefined
            }))
            .filter((m: PreloaderRenderMessage) => m.headline.length > 0 || m.subtext.length > 0);

          return {
            ...parsed,
            showPortfolioChips: parsed.showPortfolioChips === true,
            showSlideIndicators: parsed.showSlideIndicators !== false,
            visualStyle: normalizeVisualStyle(parsed.visualStyle),
            transitionStyle: normalizeTransitionStyle(parsed.transitionStyle),
            businessName: sanitizePreloaderText(parsed.businessName, 70) || 'Ceylon Organics',
            industryName: sanitizePreloaderText(parsed.industryName, 60) || 'Curated Storefront',
            tagline: sanitizePreloaderText(parsed.tagline, 140),
            logoUrl: parsed.showBrandLogo !== false ? sanitizePreloaderLogoUrl(parsed.logoUrl) : null,
            heroFallbackImage:
              sanitizePreloaderImageUrl(parsed.heroFallbackImage) ||
              sanitizedMsgs[0]?.imageUrl ||
              PRELOADER_ARTWORK_PRESETS[0].url,
            primaryColor: /^#[0-9a-f]{3,8}$/i.test(String(parsed.primaryColor || ''))
              ? parsed.primaryColor
              : '#047857',
            portfolioItems: Array.isArray(parsed.portfolioItems)
              ? parsed.portfolioItems
                  .slice(0, 4)
                  .map((it: any) => ({
                    id: sanitizePreloaderText(it?.id, 48),
                    name: sanitizePreloaderText(it?.name, 42),
                    categoryId: it?.categoryId ? sanitizePreloaderText(it.categoryId, 64) : undefined
                  }))
                  .filter((it: PreloaderPortfolioHighlight) => it.name.length > 0)
              : [],
            messages: sanitizedMsgs
          };
        }
      }
    } catch {}
  }

  return buildPreloaderSnapshot(null, 'en');
}
