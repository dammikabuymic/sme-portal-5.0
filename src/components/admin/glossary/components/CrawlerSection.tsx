import React, { useMemo } from 'react';
import { Activity, Sparkles, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';

interface CrawlerSectionProps {
  db: StoreDatabase;
  isTranslating: boolean;
  onRunCatalogCrawl: () => Promise<any>;
  onRunCmsCrawl: () => Promise<any>;
  t?: (key: string) => string;
}

export function CrawlerSection({
  db,
  isTranslating,
  onRunCatalogCrawl,
  onRunCmsCrawl,
  t = (k) => k
}: CrawlerSectionProps) {
  const audit = useMemo(() => {
    const products = Array.isArray(db.products) ? db.products : [];
    const categories = Array.isArray(db.categories) ? db.categories : [];
    const pendingItems: { kind: string; label: string; missing: string[] }[] = [];

    let missingSi = 0;
    let missingTa = 0;

    products.forEach((p: any) => {
      const nameObj = typeof p.name === 'object' ? p.name : { en: p.name };
      const missing: string[] = [];
      if (!nameObj?.si?.trim()) {
        missingSi++;
        missing.push('SI');
      }
      if (!nameObj?.ta?.trim()) {
        missingTa++;
        missing.push('TA');
      }
      if (missing.length > 0 && pendingItems.length < 12) {
        pendingItems.push({ kind: 'Product', label: nameObj?.en || p.sku || p.id, missing });
      }
    });

    categories.forEach((c: any) => {
      const nameObj = typeof c.name === 'object' ? c.name : { en: c.name };
      const missing: string[] = [];
      if (!nameObj?.si?.trim()) {
        missingSi++;
        missing.push('SI');
      }
      if (!nameObj?.ta?.trim()) {
        missingTa++;
        missing.push('TA');
      }
      if (missing.length > 0 && pendingItems.length < 12) {
        pendingItems.push({ kind: 'Category', label: nameObj?.en || c.id, missing });
      }
    });

    const cfg: any = db.config || {};
    let cmsMissing = 0;
    ['title', 'description', 'aboutTitle', 'aboutText', 'footerDescription'].forEach((field) => {
      const obj = cfg[field];
      if (obj && typeof obj === 'object' && obj.en) {
        if (!obj.si?.trim() || !obj.ta?.trim()) {
          cmsMissing++;
        }
      }
    });

    return {
      totalCatalog: products.length + categories.length,
      missingSi,
      missingTa,
      cmsMissing,
      pendingItems
    };
  }, [db.products, db.categories, db.config]);

  return (
    <div className="space-y-6 text-left">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <Activity className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                {t('deep_site_localizer_crawler') || 'Deep Site-Wide Localizer Crawler'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {t('deep_site_localizer_crawler_desc') ||
                  'Scan products, categories, and storefront CMS content using your Tier 1 Priority Glossary first before fallback translators.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isTranslating}
              onClick={onRunCatalogCrawl}
              className="min-h-9 h-auto py-1.5 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap transition"
            >
              {isTranslating ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t('run_catalog_crawl_btn') || 'Localize Missing Catalog'}</span>
            </button>

            <button
              type="button"
              disabled={isTranslating}
              onClick={onRunCmsCrawl}
              className="min-h-9 h-auto py-1.5 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap transition"
            >
              {isTranslating ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t('run_cms_crawl_btn') || 'Localize Missing CMS'}</span>
            </button>
          </div>
        </div>

        {/* Audit Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('crawler_total_catalog') || 'Catalog Items'}
            </p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-1">
              {audit.totalCatalog}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('crawler_missing_si') || 'Missing Sinhala'}
            </p>
            <p className="text-xl font-extrabold text-amber-700 tabular-nums mt-1">
              {audit.missingSi}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('crawler_missing_ta') || 'Missing Tamil'}
            </p>
            <p className="text-xl font-extrabold text-amber-700 tabular-nums mt-1">
              {audit.missingTa}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {t('crawler_missing_cms') || 'CMS Sections Pending'}
            </p>
            <p className="text-xl font-extrabold text-indigo-700 tabular-nums mt-1">
              {audit.cmsMissing}
            </p>
          </div>
        </div>

        {/* Pending Strings Sample */}
        {audit.pendingItems.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {t('crawler_all_localized') ||
                'All product and category names have Sinhala and Tamil translations populated.'}
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>{t('crawler_pending_sample') || 'Untranslated Catalog Sample'}</span>
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
              {audit.pendingItems.map((item, i) => (
                <div
                  key={`${item.label}-${i}`}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3 bg-white text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                      {item.kind}
                    </span>
                    <span className="font-semibold text-slate-800 break-words min-w-0">{item.label}</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded shrink-0">
                    Missing: {item.missing.join(', ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
