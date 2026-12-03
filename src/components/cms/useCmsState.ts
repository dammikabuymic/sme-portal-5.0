import { useState, useEffect, useRef } from 'react';
import { StoreDatabase } from '../../types';
import { CmsTabProps } from './types';

export function useCmsState({
  db,
  onSaveDb,
  setCmsExpandOtherLangs,
  triggerStatus,
  initialTab,
  quickCmsIntent
}: CmsTabProps) {
  const [cmsTab, setCmsTab] = useState<'header' | 'sections' | 'home' | 'shop' | 'about' | 'contact' | 'footer' | 'images' | 'preloader'>(
    quickCmsIntent?.tab || initialTab || 'header'
  );
  const handledCmsKeyRef = useRef<number>(quickCmsIntent?.key || 0);

  const isFirstInitialTabRun = useRef(true);

  useEffect(() => {
    if (isFirstInitialTabRun.current) {
      isFirstInitialTabRun.current = false;
      if (quickCmsIntent?.tab && !initialTab) return;
    }
    setCmsTab(initialTab || 'header');
  }, [initialTab]);

  useEffect(() => {
    if (quickCmsIntent && quickCmsIntent.key !== handledCmsKeyRef.current) {
      handledCmsKeyRef.current = quickCmsIntent.key;
      setCmsTab(quickCmsIntent.tab);
    }
  }, [quickCmsIntent]);
  const [translatingFields, setTranslatingFields] = useState<Record<string, boolean>>({});
  const [isTranslatingAll, setIsTranslatingAll] = useState(false);
  const [imageCategoryFilter, setImageCategoryFilter] = useState<'all' | 'branding' | 'banners' | 'story' | 'products' | 'categories'>('all');
  const [imageSearch, setImageSearch] = useState('');

  const translateField = async (field: string) => {
    const rawVal = (db.config as any)[field];
    const textToTranslate = typeof rawVal === 'string' ? rawVal : rawVal?.en || '';
    if (!textToTranslate || !textToTranslate.trim()) {
      triggerStatus('English text is empty. Enter some text first!', 'error');
      return;
    }

    setTranslatingFields(prev => ({ ...prev, [field]: true }));
    triggerStatus(`Translating field "${field}" to Sinhala & Tamil...`, 'success');

    const token = typeof window !== 'undefined'
      ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || sessionStorage.getItem('token') || '')
      : '';
    const authHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };

    try {
      const response = await fetch('/api/translation/translate', {
        method: 'POST',
        headers: authHeaders,
        credentials: 'include',
        body: JSON.stringify({ text: textToTranslate, from: 'en', to: 'si' })
      });
      const dataSi = await response.json();

      const resTa = await fetch('/api/translation/translate', {
        method: 'POST',
        headers: authHeaders,
        credentials: 'include',
        body: JSON.stringify({ text: textToTranslate, from: 'en', to: 'ta' })
      });
      const dataTa = await resTa.json();

      if (response.ok && resTa.ok) {
        const cur = typeof rawVal === 'string' || !rawVal ? { en: (rawVal as string) || '' } : { ...rawVal };
        cur.si = dataSi.translatedText || '';
        cur.ta = dataTa.translatedText || '';

        onSaveDb({ ...db, config: { ...db.config, [field]: cur } });
        triggerStatus(`Successfully localized "${field}" into Sinhala and Tamil!`, 'success');
        setCmsExpandOtherLangs(true);
      } else {
        triggerStatus('Individual translation failed. Please try again.', 'error');
      }
    } catch (err) {
      console.error('[translateField Error]:', err);
      triggerStatus('Network connection error during translation.', 'error');
    } finally {
      setTranslatingFields(prev => ({ ...prev, [field]: false }));
    }
  };

  const translateAllCmsFields = async () => {
    setIsTranslatingAll(true);
    triggerStatus('Starting full CMS auto-localization crawl...', 'success');

    const token = typeof window !== 'undefined'
      ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || sessionStorage.getItem('token') || '')
      : '';
    const authHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };

    try {
      const response = await fetch('/api/translation/translate-cms-all', {
        method: 'POST',
        headers: authHeaders,
        credentials: 'include'
      });
      const data = await response.json();

      if (response.ok && data.success) {
        onSaveDb({ ...db, config: data.config });
        triggerStatus(`CMS bulk translation successful! Auto-localized ${data.processedActions} fields.`, 'success');
        setCmsExpandOtherLangs(true);
      } else {
        triggerStatus(data.error || 'Bulk translation failed.', 'error');
      }
    } catch (err) {
      console.error('[translateAllCmsFields Error]:', err);
      triggerStatus('Network connection error during bulk translation.', 'error');
    } finally {
      setIsTranslatingAll(false);
    }
  };

  return {
    cmsTab, setCmsTab,
    translatingFields,
    isTranslatingAll,
    imageCategoryFilter, setImageCategoryFilter,
    imageSearch, setImageSearch,
    translateField,
    translateAllCmsFields
  };
}
