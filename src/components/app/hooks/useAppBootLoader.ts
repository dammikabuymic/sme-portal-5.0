import { useEffect, startTransition, Dispatch, SetStateAction } from 'react';
import { StoreDatabase } from '../../../types';
import {
  DEFAULT_TEMPLATE_ID,
  ensureTemplateSettings,
  registerRuntimeSiteTemplates,
  resolveCanonicalTemplateId
} from '../../../utils/templateHelper';
import { registerRuntimeIndustryTemplates } from '../../../data/industryProfiles';
import { preloadTemplateBundle, isTemplatePreloaded } from '../../../utils/templatePreloader';
import { normalizeProductBadgeText } from '../../../utils/productBadgeHelper';
import {
  bootDelay,
  parseOnboardingInviteParams,
  fetchBootJsonWithAbort,
  hydrateDbFromModularEndpoints,
  refreshStoreDatabaseSnapshot
} from './useAppBootHelpers';
import { syncPreloaderSnapshotToStorage } from '../../../utils/preloaderHelper';

export { parseOnboardingInviteParams, refreshStoreDatabaseSnapshot };

export function useAppBootLoader(params: {
  db: StoreDatabase | null;
  isDbLoaded: boolean;
  dbLoadAttempt: number;
  previewLayout: string | null;
  settledLayout: string;
  isAdminMode: boolean;
  isSuperAdminMode: boolean;
  setIsDbLoaded: Dispatch<SetStateAction<boolean>>;
  setDb: Dispatch<SetStateAction<StoreDatabase | null>>;
  setDbError: Dispatch<SetStateAction<string | null>>;
  setLoadingStage: Dispatch<SetStateAction<string>>;
  setLoadingMessage: Dispatch<SetStateAction<string>>;
  setLoadingProgress: Dispatch<SetStateAction<number>>;
  setSettledLayout: Dispatch<SetStateAction<string>>;
  setIsSwitchingTemplate: Dispatch<SetStateAction<boolean>>;
  setOnboardingInviteParams: Dispatch<SetStateAction<{ tenantId: string; invite: string } | null>>;
  setIsAdminMode: Dispatch<SetStateAction<boolean>>;
  setIsSuperAdminMode: Dispatch<SetStateAction<boolean>>;
  setLang: (newLang: 'en' | 'si' | 'ta') => void;
}) {
  const {
    db,
    isDbLoaded,
    dbLoadAttempt,
    previewLayout,
    settledLayout,
    isAdminMode,
    isSuperAdminMode,
    setIsDbLoaded,
    setDb,
    setDbError,
    setLoadingStage,
    setLoadingMessage,
    setLoadingProgress,
    setSettledLayout,
    setIsSwitchingTemplate,
    setOnboardingInviteParams,
    setIsAdminMode,
    setIsSuperAdminMode,
    setLang
  } = params;

  useEffect(() => {
    try {
      localStorage.removeItem('ceylon_organics_db');
      localStorage.removeItem('logged_customer');
    } catch {}

    let isMounted = true;
    const activeControllers = new Set<AbortController>();

    const runQueuedBoot = async () => {
      const maxAttempts = 5;
      const retryDelays = [450, 900, 1400, 2000];
      let lastError: any = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (!isMounted) return;
        try {
          setLoadingStage(attempt === 1 ? 'Step 1 of 3' : 'Reconnecting');
          setLoadingMessage(
            attempt === 1
              ? 'Pooling storefront configuration and product catalog...'
              : `Synchronizing storefront data (attempt ${attempt} of ${maxAttempts})...`
          );
          setLoadingProgress(30);

          const ts = Date.now();
          let dbData: any = null;
          let activeTemplateRes: any = null;

          try {
            const [primaryDb, tplRes] = await Promise.all([
              fetchBootJsonWithAbort(`/api/db?_t=${ts}`, 12000, activeControllers),
              fetchBootJsonWithAbort(`/api/templates/active?_t=${ts}`, 8000, activeControllers).catch(() => null)
            ]);
            dbData = primaryDb;
            activeTemplateRes = tplRes;
          } catch (primaryErr: any) {
            if (attempt === maxAttempts) {
              const fallbackDb = await hydrateDbFromModularEndpoints(ts, activeControllers);
              if (fallbackDb) {
                dbData = fallbackDb;
              } else {
                throw primaryErr;
              }
            } else {
              throw primaryErr;
            }
          }
          if (!isMounted) return;

          if ((!Array.isArray(dbData.products) || dbData.products.length === 0) || (!Array.isArray(dbData.categories) || dbData.categories.length === 0)) {
            const [prodsRes, catsRes] = await Promise.all([
              fetchBootJsonWithAbort(`/api/v1/products?_t=${ts}`, 6000, activeControllers).catch(() => null),
              fetchBootJsonWithAbort(`/api/v1/categories?_t=${ts}`, 6000, activeControllers).catch(() => null)
            ]);
            if (!isMounted) return;
            if (prodsRes?.products && Array.isArray(prodsRes.products) && prodsRes.products.length > 0 && (!Array.isArray(dbData.products) || dbData.products.length === 0)) {
              dbData.products = prodsRes.products.map((p: any) => ({
                ...p,
                badges: normalizeProductBadgeText(p.badges) || undefined
              }));
            }
            if (catsRes?.categories && Array.isArray(catsRes.categories) && catsRes.categories.length > 0 && (!Array.isArray(dbData.categories) || dbData.categories.length === 0)) {
              dbData.categories = catsRes.categories;
            }
          }

          setLoadingStage('Step 2 of 3');
          setLoadingMessage('Resolving configured storefront template & color preferences...');
          setLoadingProgress(65);

          if (activeTemplateRes?.success) {
            if (!dbData.config) dbData.config = {};
            if (typeof activeTemplateRes.templateConfigured === 'boolean') {
              dbData.config.templateConfigured = activeTemplateRes.templateConfigured;
            }
            if (activeTemplateRes.templateConfigured && activeTemplateRes.activeTemplateId) {
              dbData.config.layoutTemplate = activeTemplateRes.activeTemplateId;
              dbData.config.activeThemeLayout = activeTemplateRes.activeTemplateId;
            }
          }

          if (Array.isArray(dbData?.industryTemplates)) {
            registerRuntimeIndustryTemplates(dbData.industryTemplates);
          }
          if (Array.isArray(dbData?.siteTemplates)) {
            registerRuntimeSiteTemplates(dbData.siteTemplates);
          }

          const validated = ensureTemplateSettings(dbData);
          const resolvedLayout = validated.config?.templateConfigured
            ? resolveCanonicalTemplateId(validated.config?.layoutTemplate || validated.config?.activeThemeLayout || DEFAULT_TEMPLATE_ID, validated.siteTemplates)
            : DEFAULT_TEMPLATE_ID;

          setLoadingStage('Step 3 of 3');
          setLoadingMessage('Preloading template interface modules for smooth display...');
          setLoadingProgress(90);

          await preloadTemplateBundle(resolvedLayout, validated.siteTemplates);
          if (!isMounted) return;

          setLoadingProgress(100);
          try {
            syncPreloaderSnapshotToStorage(validated, (validated.config as any)?.defaultLanguage || 'en');
          } catch {}
          startTransition(() => {
            setSettledLayout(resolvedLayout);
            setDb(validated);
            setIsDbLoaded(true);
            setDbError(null);
          });

          try {
            if (window.location.pathname.startsWith('/onboarding')) {
              const inviteParams = parseOnboardingInviteParams();
              if (inviteParams) {
                setOnboardingInviteParams(inviteParams);
                setIsAdminMode(false);
                setIsSuperAdminMode(false);
              } else if (!validated.config?.storefrontSetupRequired) {
                window.history.replaceState(null, '', '/');
              } else if (
                !window.location.pathname.startsWith('/superadmin') &&
                !window.location.search.includes('superadmin') &&
                !window.location.hash.includes('superadmin')
              ) {
                setIsAdminMode(true);
              }
            }
          } catch {}

          if (isAdminMode || isSuperAdminMode) {
            const explicitAdminLang = sessionStorage.getItem('admin_session_lang') as 'en' | 'si' | 'ta' | null;
            if (!explicitAdminLang && validated?.config?.adminDefaultLanguage) {
              setLang(validated.config.adminDefaultLanguage);
            }
          }
          return;
        } catch (err: any) {
          lastError = err;
          if (!isMounted) return;
          if (attempt < maxAttempts) {
            await bootDelay(retryDelays[attempt - 1] ?? 1500);
          }
        }
      }

      if (!isMounted) return;
      console.error('[Storefront] Failed to load store database after retries:', lastError?.message || lastError);
      setIsDbLoaded(false);
      setDbError(
        lastError?.name === 'AbortError'
          ? 'Connection timed out while loading storefront.'
          : (lastError?.message || 'Failed to load store configuration')
      );
    };

    runQueuedBoot();

    return () => {
      isMounted = false;
      activeControllers.forEach(c => c.abort());
      activeControllers.clear();
    };
  }, [dbLoadAttempt]);

  const desiredLayout = resolveCanonicalTemplateId(
    previewLayout ||
      (db?.config?.templateConfigured
        ? (db?.config?.layoutTemplate || db?.config?.activeThemeLayout || DEFAULT_TEMPLATE_ID)
        : DEFAULT_TEMPLATE_ID),
    db?.siteTemplates
  );

  useEffect(() => {
    if (!isDbLoaded || desiredLayout === settledLayout) return;
    if (isTemplatePreloaded(desiredLayout, db?.siteTemplates)) {
      startTransition(() => {
        setSettledLayout(desiredLayout);
        setIsSwitchingTemplate(false);
      });
      return;
    }

    let cancelled = false;
    setIsSwitchingTemplate(true);
    preloadTemplateBundle(desiredLayout, db?.siteTemplates)
      .then(() => {
        if (cancelled) return;
        startTransition(() => {
          setSettledLayout(desiredLayout);
          setIsSwitchingTemplate(false);
        });
      })
      .catch(() => {
        if (cancelled) return;
        startTransition(() => {
          setSettledLayout(desiredLayout);
          setIsSwitchingTemplate(false);
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isDbLoaded, desiredLayout, settledLayout]);
}
