import { useState, useEffect, useCallback } from 'react';
import { GlossaryTabProps } from './types';

function buildAuthHeaders(isJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (isJson) headers['Content-Type'] = 'application/json';
  if (typeof window !== 'undefined') {
    const token =
      sessionStorage.getItem('csrlmpToken') ||
      sessionStorage.getItem('adminToken') ||
      sessionStorage.getItem('token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export type GlossarySubTab =
  | 'overrides'
  | 'botanical'
  | 'dictionary_db'
  | 'hitl'
  | 'crawler'
  | 'cts';

export function useGlossaryState({ db, onSaveDb, triggerStatus, t }: GlossaryTabProps) {
  const [glossarySubTab, setGlossarySubTab] = useState<GlossarySubTab>('overrides');
  const [dictSearchQuery, setDictSearchQuery] = useState('');
  const [translationCacheLogs, setTranslationCacheLogs] = useState<any[]>(
    () => (Array.isArray(db.translationCache) ? db.translationCache : [])
  );
  const [ctsOnline, setCtsOnline] = useState<boolean | null>(null);
  const [isSyncingCts, setIsSyncingCts] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const checkCtsHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/translation/health', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setCtsOnline(data.status === 'ok');
      } else {
        setCtsOnline(false);
      }
    } catch {
      setCtsOnline(false);
    }
  }, []);

  const fetchTranslationCache = useCallback(async () => {
    try {
      const res = await fetch('/api/translation/cache', {
        headers: buildAuthHeaders(false),
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.cache)) {
        setTranslationCacheLogs(data.cache);
      }
    } catch (err) {
      console.error('Failed to fetch translation cache', err);
    }
  }, []);

  const refreshGlossaryFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/translation/glossary', {
        headers: buildAuthHeaders(false),
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success) {
        onSaveDb({
          ...db,
          translationGlossary: Array.isArray(data.translationGlossary) ? data.translationGlossary : (db.translationGlossary || []),
          glossary: Array.isArray(data.glossary) ? data.glossary : (db.glossary || []),
          config: {
            ...db.config,
            dictionary: data.dictionary || (db.config as any)?.dictionary || {}
          }
        });
      }
    } catch {}
  }, [db, onSaveDb]);

  useEffect(() => {
    checkCtsHealth();
  }, [checkCtsHealth]);

  useEffect(() => {
    if (glossarySubTab === 'hitl') {
      fetchTranslationCache();
    } else if (glossarySubTab === 'cts') {
      checkCtsHealth();
    }
  }, [glossarySubTab, fetchTranslationCache, checkCtsHealth]);

  const saveTermOverride = async (payload: {
    id?: string;
    termEn: string;
    termSi: string;
    termTa?: string;
    originalTermEn?: string;
    originalTermSi?: string;
  }) => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/glossary', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      const nextList = Array.isArray(data.translationGlossary)
        ? data.translationGlossary
        : [
            ...(db.translationGlossary || []).filter(
              (g) => g.term_en?.toLowerCase() !== payload.termEn.trim().toLowerCase()
            ),
            data.glossary
          ];
      onSaveDb({
        ...db,
        translationGlossary: nextList
      });
      triggerStatus(
        t('glossary_rule_saved_toast') || `Saved priority glossary translation for "${payload.termEn}".`,
        'success'
      );
      return true;
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to save glossary rule.', 'error');
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const deleteTermOverride = async (payload: { id?: string; termSi?: string; termEn?: string }) => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/glossary/delete', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      onSaveDb({
        ...db,
        translationGlossary: data.translationGlossary || []
      });
      triggerStatus(t('glossary_rule_deleted_toast') || 'Glossary term override removed.', 'success');
      return true;
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to delete glossary entry.', 'error');
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const saveIndustryGlossary = async (payload: {
    action?: 'upsert' | 'delete';
    id?: string;
    termEn?: string;
    termSi?: string;
    termTa?: string;
    definitionEn?: string;
    definitionSi?: string;
    definitionTa?: string;
    category?: string;
    scientificName?: string;
    syncToPriorityGlossary?: boolean;
  }) => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/translation/industry-glossary', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      onSaveDb({
        ...db,
        glossary: data.glossary || [],
        translationGlossary: data.translationGlossary || db.translationGlossary || []
      });
      triggerStatus(
        payload.action === 'delete'
          ? (t('industry_term_deleted_toast') || 'Industry term deleted.')
          : (t('industry_term_saved_toast') || 'Industry terminology saved successfully.'),
        'success'
      );
      return true;
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to update industry glossary.', 'error');
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const saveDictionaryEntry = async (payload: {
    action?: 'upsert' | 'delete';
    key: string;
    originalKey?: string;
    en?: string;
    si?: string;
    ta?: string;
  }) => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/translation/dictionary', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      onSaveDb({
        ...db,
        config: {
          ...db.config,
          dictionary: data.dictionary || {}
        }
      });
      triggerStatus(
        payload.action === 'delete'
          ? (t('dictionary_key_deleted_toast') || `Removed dictionary key "${payload.key}".`)
          : (t('dictionary_key_saved_toast') || `Saved dictionary key "${payload.key}".`),
        'success'
      );
      return true;
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to update dictionary entry.', 'error');
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const updateCacheEntry = async (payload: {
    sinhalaText: string;
    englishText?: string;
    tamilText?: string;
    context?: string;
  }) => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/translation/cache/update', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      if (Array.isArray(data.cache)) {
        setTranslationCacheLogs(data.cache);
        onSaveDb({ ...db, translationCache: data.cache });
      } else {
        fetchTranslationCache();
      }
      triggerStatus(
        t('hitl_cache_updated_toast') || 'Verified translation saved & propagated.',
        'success'
      );
      return true;
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to update cache entry.', 'error');
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const deleteCacheEntry = async (payload: { sinhalaText?: string; englishText?: string }) => {
    setIsBusy(true);
    try {
      const res = await fetch('/api/translation/cache/delete', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      if (Array.isArray(data.cache)) {
        setTranslationCacheLogs(data.cache);
        onSaveDb({ ...db, translationCache: data.cache });
      }
      triggerStatus(t('hitl_cache_deleted_toast') || 'Cache entry deleted.', 'success');
      return true;
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to delete cache entry.', 'error');
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const testTranslationPipeline = async (payload: {
    text: string;
    targetLang: 'en' | 'si' | 'ta';
    isNameField?: boolean;
  }) => {
    setIsTranslating(true);
    try {
      const res = await fetch('/api/translation/test', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      return data;
    } catch (err: any) {
      triggerStatus(err.message || 'Translation test failed.', 'error');
      return null;
    } finally {
      setIsTranslating(false);
    }
  };

  const runCatalogCrawl = async () => {
    setIsTranslating(true);
    try {
      const res = await fetch('/api/translation/pre-translate-all', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      onSaveDb({
        ...db,
        products: Array.isArray(data.products) ? data.products : db.products,
        categories: Array.isArray(data.categories) ? data.categories : db.categories
      });
      triggerStatus(data.msg || `Updated ${data.processedActions || 0} catalog fields.`, 'success');
      return data;
    } catch (err: any) {
      triggerStatus(err.message || 'Catalog localization failed.', 'error');
      return null;
    } finally {
      setIsTranslating(false);
    }
  };

  const runCmsCrawl = async () => {
    setIsTranslating(true);
    try {
      const res = await fetch('/api/translation/translate-cms-all', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }
      if (data.config) {
        onSaveDb({ ...db, config: data.config });
      }
      triggerStatus(data.message || `Updated ${data.processedActions || 0} CMS fields.`, 'success');
      return data;
    } catch (err: any) {
      triggerStatus(err.message || 'CMS localization failed.', 'error');
      return null;
    } finally {
      setIsTranslating(false);
    }
  };

  const triggerCtsSync = async () => {
    setIsSyncingCts(true);
    try {
      const res = await fetch('/api/translation/sync-now', {
        method: 'POST',
        headers: buildAuthHeaders(true),
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      onSaveDb({
        ...db,
        translationSyncState: {
          lastSync: data.lastSync || new Date().toISOString(),
          version: data.version || 0
        }
      });
      triggerStatus(
        data.success
          ? (t('cts_sync_success_toast') || 'CTS synchronization completed.')
          : (t('cts_sync_noop_toast') || 'CTS repository already up to date.'),
        'success'
      );
      return data;
    } catch (err: any) {
      triggerStatus(err.message || 'CTS sync failed.', 'error');
      return null;
    } finally {
      setIsSyncingCts(false);
    }
  };

  return {
    glossarySubTab,
    setGlossarySubTab,
    dictSearchQuery,
    setDictSearchQuery,
    translationCacheLogs,
    setTranslationCacheLogs,
    ctsOnline,
    isSyncingCts,
    isTranslating,
    isBusy,
    checkCtsHealth,
    fetchTranslationCache,
    refreshGlossaryFromServer,
    saveTermOverride,
    deleteTermOverride,
    saveIndustryGlossary,
    saveDictionaryEntry,
    updateCacheEntry,
    deleteCacheEntry,
    testTranslationPipeline,
    runCatalogCrawl,
    runCmsCrawl,
    triggerCtsSync
  };
}

