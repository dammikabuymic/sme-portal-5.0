import { startTransition, Dispatch, SetStateAction } from 'react';
import { StoreDatabase } from '../../../types';
import {
  DEFAULT_TEMPLATE_ID,
  ensureTemplateSettings,
  registerRuntimeSiteTemplates,
  resolveCanonicalTemplateId
} from '../../../utils/templateHelper';
import { registerRuntimeIndustryTemplates } from '../../../data/industryProfiles';
import { preloadTemplateBundle } from '../../../utils/templatePreloader';
import { syncPreloaderSnapshotToStorage } from '../../../utils/preloaderHelper';

export function bootDelay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function parseOnboardingInviteParams(): { tenantId: string; invite: string } | null {
  try {
    if (typeof window === 'undefined') return null;
    if (!window.location.pathname.startsWith('/onboarding')) return null;
    const params = new URLSearchParams(window.location.search);
    const tenantId = (params.get('tenantId') || '').trim();
    const invite = (params.get('invite') || '').trim();
    if (tenantId && invite) {
      return { tenantId, invite };
    }
  } catch {}
  return null;
}

export function getOptionalAuthHeaders(): Record<string, string> {
  try {
    const token =
      sessionStorage.getItem('csrlmpToken') ||
      sessionStorage.getItem('adminToken') ||
      sessionStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function fetchBootJsonWithAbort(
  url: string,
  timeoutMs: number,
  activeControllers: Set<AbortController>
) {
  const ctrl = new AbortController();
  activeControllers.add(ctrl);
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache, no-store, max-age=0',
        Pragma: 'no-cache',
        'X-Requested-With': 'XMLHttpRequest',
        ...getOptionalAuthHeaders()
      },
      signal: ctrl.signal
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const rawText = await res.text();
    const trimmed = rawText.trimStart();
    if (
      contentType.includes('text/html') ||
      trimmed.startsWith('<!doctype') ||
      trimmed.startsWith('<html') ||
      trimmed.startsWith('<')
    ) {
      const err: any = new Error(
        `Received HTML instead of JSON from ${url.split('?')[0]} (HTTP ${res.status})`
      );
      err.isHtmlResponse = true;
      throw err;
    }
    let parsed: any = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : {};
    } catch {
      throw new Error(`Invalid JSON response from ${url.split('?')[0]} (HTTP ${res.status})`);
    }
    if (!res.ok) {
      throw new Error(parsed?.message || parsed?.error || `HTTP ${res.status}`);
    }
    return parsed;
  } finally {
    clearTimeout(timer);
    activeControllers.delete(ctrl);
  }
}

export async function hydrateDbFromModularEndpoints(
  ts: number,
  activeControllers: Set<AbortController>
) {
  const [themeRes, activeTemplateRes, prodsRes, catsRes] = await Promise.all([
    fetchBootJsonWithAbort(`/api/config/theme?_t=${ts}`, 8000, activeControllers).catch(() => null),
    fetchBootJsonWithAbort(`/api/templates/active?_t=${ts}`, 8000, activeControllers).catch(() => null),
    fetchBootJsonWithAbort(`/api/v1/products?_t=${ts}`, 8000, activeControllers).catch(() => null),
    fetchBootJsonWithAbort(`/api/v1/categories?_t=${ts}`, 8000, activeControllers).catch(() => null)
  ]);
  const baseConfig = themeRes?.config || activeTemplateRes?.config;
  if (!baseConfig && !Array.isArray(prodsRes?.products) && !Array.isArray(catsRes?.categories)) {
    return null;
  }
  return {
    products: Array.isArray(prodsRes?.products) ? prodsRes.products : [],
    categories: Array.isArray(catsRes?.categories) ? catsRes.categories : [],
    config: baseConfig || {
      layoutTemplate: activeTemplateRes?.activeTemplateId || DEFAULT_TEMPLATE_ID,
      activeThemeLayout: activeTemplateRes?.activeTemplateId || DEFAULT_TEMPLATE_ID,
      templateConfigured: Boolean(activeTemplateRes?.templateConfigured),
      currency: 'LKR',
      language: 'en'
    },
    coupons: [],
    announcements: [],
    glossary: [],
    pickupLocations: [],
    districts: [],
    deliveryDistricts: [],
    couriers: [],
    systemConfiguration: themeRes?.systemConfiguration || [],
    siteTemplates: activeTemplateRes?.activeTemplate ? [activeTemplateRes.activeTemplate] : [],
    industries: [],
    industryTemplates: [],
    mediaAssets: []
  };
}

export async function refreshStoreDatabaseSnapshot(params: {
  setSettledLayout: Dispatch<SetStateAction<string>>;
  setDb: Dispatch<SetStateAction<StoreDatabase | null>>;
}) {
  const { setSettledLayout, setDb } = params;
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Cache-Control': 'no-cache, no-store, max-age=0',
      Pragma: 'no-cache',
      'X-Requested-With': 'XMLHttpRequest',
      ...getOptionalAuthHeaders()
    };

    const res = await fetch(`/api/db?_t=${Date.now()}`, {
      cache: 'no-store',
      credentials: 'include',
      headers
    });
    if (res.ok) {
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const rawText = await res.text();
      const trimmed = rawText.trimStart();
      if (
        contentType.includes('text/html') ||
        trimmed.startsWith('<!doctype') ||
        trimmed.startsWith('<html') ||
        trimmed.startsWith('<')
      ) {
        return;
      }
      const data = rawText ? JSON.parse(rawText) : {};
      if (Array.isArray(data?.industryTemplates)) {
        registerRuntimeIndustryTemplates(data.industryTemplates);
      }
      if (Array.isArray(data?.siteTemplates)) {
        registerRuntimeSiteTemplates(data.siteTemplates);
      }
      const validated = ensureTemplateSettings(data);
      const target = validated.config?.templateConfigured
        ? resolveCanonicalTemplateId(validated.config?.layoutTemplate || DEFAULT_TEMPLATE_ID, validated.siteTemplates)
        : DEFAULT_TEMPLATE_ID;
      try {
        syncPreloaderSnapshotToStorage(validated, (validated.config as any)?.defaultLanguage || 'en');
      } catch {}
      await preloadTemplateBundle(target, validated.siteTemplates);
      startTransition(() => {
        setSettledLayout(target);
        setDb(validated);
      });
      try {
        if (window.location.pathname.startsWith('/onboarding') && !parseOnboardingInviteParams() && !validated.config?.storefrontSetupRequired) {
          window.history.replaceState(null, '', '/');
        }
      } catch {}
    }
  } catch {}
}
