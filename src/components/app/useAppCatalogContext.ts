import React from 'react';
import { StoreDatabase } from '../../types';
import { AppState } from './useAppState';
import { getIndustryProfile } from '../../data/industryProfiles';
import { LEGACY_SAMPLE_CATEGORY_IDS, LEGACY_SAMPLE_PRODUCT_IDS } from '../../utils/industrySync';
import {
  isBaselineSpiceSampleCategory,
  isBaselineSpiceSampleProduct,
  isUntouchedBaselineSeedCategory,
  isUntouchedBaselineSeedProduct
} from '../../utils/industry/baselineSeedRegistry';
import { isDefaultTenantIdentifier } from '../../utils/idGenerator';
import { isArchivedProductBadge } from '../../utils/productBadgeHelper';

export function useAppCatalogContext(state: AppState) {
  const db = state.db;

  // Synchronize SEO & OpenGraph social metadata with public storefront document
  React.useEffect(() => {
    if (!db?.config) return;
    const storeTitle = state.renderLocal(db.config.seoTitle) || state.renderLocal(db.config.title) || 'Storefront';
    const storeDesc = state.renderLocal(db.config.seoDescription) || state.renderLocal(db.config.description) || state.renderLocal(db.config.tagline) || '';

    document.title = storeTitle;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', storeDesc);

    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (!ogTitle) {
      ogTitle = document.createElement('meta');
      ogTitle.setAttribute('property', 'og:title');
      document.head.appendChild(ogTitle);
    }
    ogTitle.setAttribute('content', storeTitle);

    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (!ogDesc) {
      ogDesc = document.createElement('meta');
      ogDesc.setAttribute('property', 'og:description');
      document.head.appendChild(ogDesc);
    }
    ogDesc.setAttribute('content', storeDesc);

    const shareImg = db.config.ogImage || db.config.heroBannerImage || db.config.logoUrl;
    if (shareImg) {
      let ogImg = document.querySelector('meta[property="og:image"]');
      if (!ogImg) {
        ogImg = document.createElement('meta');
        ogImg.setAttribute('property', 'og:image');
        document.head.appendChild(ogImg);
      }
      ogImg.setAttribute('content', shareImg);
    }
  }, [db?.config, state.lang]);

  const currentIndustry = db?.config?.industry || db?.config?.industrySector || 'spices_condiments';
  const profile = getIndustryProfile(currentIndustry);
  const canonicalId = profile?.id || currentIndustry;
  const industryPrefix = `prod-${canonicalId}-`;
  const categoryPrefix = `cat-${canonicalId}-`;

  const relevantCategories = React.useMemo(() => {
    return (db?.categories || []).filter(c => {
      const cTenant = (c as any).tenantId || (c as any).tenant_id;
      if (cTenant && !isDefaultTenantIdentifier(cTenant)) return false;
      if (cTenant?.startsWith('test-') || cTenant?.startsWith('tenant-')) return false;

      const isBaselineSpiceCat =
        isUntouchedBaselineSeedCategory(c) ||
        isBaselineSpiceSampleCategory(c) ||
        LEGACY_SAMPLE_CATEGORY_IDS.includes(c.id);

      if (isBaselineSpiceCat && canonicalId !== 'spices_condiments' && currentIndustry !== 'spices_condiments') {
        return false;
      }

      const isMerchantCategory = c.isCustomized === true || (c as any).is_customized === true;
      if (isMerchantCategory) return true;

      if (['cat-teas', 'cat-wellness', 'cat-oils', 'cat-honey'].includes(c.id)) {
        return false;
      }
      if (LEGACY_SAMPLE_CATEGORY_IDS.includes(c.id)) {
        return canonicalId === 'spices_condiments' || currentIndustry === 'spices_condiments';
      }

      const seedInd = c.seedIndustryId || (c as any).seed_industry_id;
      if (seedInd) {
        return seedInd === currentIndustry || seedInd === canonicalId;
      }

      if (c.id && (c.id.startsWith(categoryPrefix) || c.id.startsWith(`cat-${currentIndustry}-`))) {
        return true;
      }
      if (profile?.sampleCategories?.some(sc => sc.id === c.id || (typeof sc.name === 'object' && sc.name?.en === (c.name as any)?.en))) {
        return true;
      }

      if (canonicalId === 'spices_condiments') {
        if (['cat-spices', 'cat-herbs', 'cat-coconut', 'cat-tea', 'CAT-SPIC-001', 'CAT-TEAS-002', 'CAT-COCO-003'].includes(c.id)) return true;
      }

      return !c.isSampleSeed && !(c as any).is_sample_seed;
    });
  }, [db?.categories, currentIndustry, canonicalId, categoryPrefix, profile]);

  const validCatIds = React.useMemo(() => new Set(relevantCategories.map(c => c.id)), [relevantCategories]);

  const relevantProducts = React.useMemo(() => {
    return (db?.products || []).filter(p => {
      const pTenant = (p as any).tenantId || (p as any).tenant_id;
      if (pTenant && !isDefaultTenantIdentifier(pTenant)) return false;
      if (pTenant?.startsWith('test-') || pTenant?.startsWith('tenant-')) return false;
      const nameEn = typeof p.name === 'string' ? p.name : ((p.name as any)?.en || '');
      if (p.id?.startsWith('PROD-') && (nameEn === 'Prod 1' || nameEn === 'Prod 2' || nameEn.includes('Quota'))) return false;
      if (['Prod 1', 'Prod 2', 'Prod 3 (Exceeds Quota)', 'Authoritative Cinnamon Pack', 'Commit Stock Product', 'Rare Spices Item', 'Concurrent Webhook Product', 'Authoritative Organic Ceylon Tea', 'Release Stock Product', 'Retry Product', 'Limited Stock Spices', 'Webhook Product'].includes(nameEn)) return false;
      if (p.id?.startsWith('PROD-CONCUR') || p.id?.startsWith('PROD-RETRY') || p.id?.startsWith('PROD-PRICE') || p.id?.startsWith('PROD-STOCK') || p.id?.startsWith('PROD-COMMIT') || p.id?.startsWith('PROD-RELEASE')) return false;

      if (isArchivedProductBadge(p.badges) || (p as any).status === 'archived') return false;

      const isBaselineSpiceProd =
        isUntouchedBaselineSeedProduct(p) ||
        isBaselineSpiceSampleProduct(p);

      if (isBaselineSpiceProd && canonicalId !== 'spices_condiments' && currentIndustry !== 'spices_condiments') {
        return false;
      }

      if (validCatIds.size > 0 && p.categoryId && !validCatIds.has(p.categoryId)) {
        return false;
      }

      if (LEGACY_SAMPLE_PRODUCT_IDS.includes(p.id)) {
        return canonicalId === 'spices_condiments' || currentIndustry === 'spices_condiments';
      }

      if (p.isSampleSeed || (p as any).is_sample_seed) {
        if (p.isCustomized || (p as any).is_customized) return true;
        const seedInd = p.seedIndustryId || (p as any).seed_industry_id;
        if (seedInd) {
          return seedInd === currentIndustry || seedInd === canonicalId;
        }
        if (p.id && (p.id.startsWith(industryPrefix) || p.id.startsWith(`prod-${currentIndustry}-`))) {
          return true;
        }
        if (canonicalId === 'spices_condiments') {
          const canonicalSpiceIds = ['prod-cinnamon', 'prod-blackpepper', 'prod-cardamom', 'prod-turmeric', 'prod-moringa', 'prod-ashwagandha', 'prod-cloves', 'prod-nutmeg', 'PRD-SPIC-0001', 'PRD-SPIC-0002', 'PRD-TEAS-0003', 'PRD-COCO-0004'];
          return canonicalSpiceIds.includes(p.id);
        }
        return false;
      }

      const isMerchantProduct = p.isCustomized === true || (p as any).is_customized === true;
      if (isMerchantProduct) return true;

      return !p.isSampleSeed && !(p as any).is_sample_seed;
    });
  }, [db?.products, currentIndustry, canonicalId, industryPrefix, validCatIds]);

  const didHydrateUrlRef = React.useRef(false);

  React.useEffect(() => {
    state.setSelectedCategory('all');
  }, [currentIndustry]);

  React.useEffect(() => {
    if (state.selectedCategory !== 'all' && !validCatIds.has(state.selectedCategory)) {
      state.setSelectedCategory('all');
    }
  }, [validCatIds, state.selectedCategory]);

  React.useEffect(() => {
    if (!state.isDbLoaded || !db || didHydrateUrlRef.current) return;
    didHydrateUrlRef.current = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const urlPage = params.get('page');
      const urlCat = params.get('category');
      const urlProd = params.get('product');
      if (urlPage && ['home', 'shop', 'about', 'contact', 'dashboard'].includes(urlPage)) {
        state.setActivePage(urlPage as any);
      }
      if (urlCat && (urlCat === 'all' || validCatIds.has(urlCat))) {
        state.setSelectedCategory(urlCat);
      }
      if (urlProd) {
        const matchedProd = relevantProducts.find(p => p.id === urlProd);
        if (matchedProd) {
          state.setSelectedProduct(matchedProd);
          if (!urlCat && matchedProd.categoryId && validCatIds.has(matchedProd.categoryId)) {
            state.setSelectedCategory(matchedProd.categoryId);
          }
          if (!urlPage) {
            state.setActivePage('shop');
          }
        }
      }
    } catch {}
  }, [state.isDbLoaded, db, validCatIds, relevantProducts]);

  const handleNavigateCategory = React.useCallback((catId: string) => {
    state.setSearchQuery('');
    state.setSelectedCategory(catId || 'all');
  }, [state.setSearchQuery, state.setSelectedCategory]);

  const activeDb: StoreDatabase | null = React.useMemo(() => {
    if (!db || !state.isDbLoaded) return null;
    return {
      ...db,
      categories: relevantCategories,
      products: relevantProducts
    };
  }, [db, relevantCategories, relevantProducts, state.isDbLoaded]);

  const filteredProducts = React.useMemo(() => {
    if (!activeDb) return [];
    return relevantProducts.filter(p => {
      const matchesCategory = state.selectedCategory === 'all' || p.categoryId === state.selectedCategory;
      const nameStr = state.renderLocal(p.name);
      const matchesSearch = !state.searchQuery || nameStr.toLowerCase().includes(state.searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [relevantProducts, state.selectedCategory, state.searchQuery, state.renderLocal, activeDb]);

  const maxContentWidth = activeDb?.config?.maxDesktopContentWidth || 'full';
  const contentWidthClass = React.useMemo(() => {
    switch (maxContentWidth) {
      case '1200px':
        return 'w-full max-w-[1200px] mx-auto';
      case '1280px':
        return 'w-full max-w-7xl mx-auto';
      case '1440px':
        return 'w-full max-w-[1440px] mx-auto';
      case '1600px':
        return 'w-full max-w-[1600px] mx-auto';
      case '1920px':
        return 'w-full max-w-[1920px] mx-auto';
      case 'full':
      default:
        return 'w-full';
    }
  }, [maxContentWidth]);

  return {
    activeDb,
    filteredProducts,
    contentWidthClass,
    handleNavigateCategory
  };
}
