import React, { useState, useMemo } from 'react';
import {
  Clock,
  RefreshCw,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  ArrowUpRight
} from 'lucide-react';

interface HitlCacheSectionProps {
  logs: any[];
  isBusy: boolean;
  onUpdateCache: (payload: {
    sinhalaText: string;
    englishText?: string;
    tamilText?: string;
    context?: string;
  }) => Promise<boolean>;
  onDeleteCache: (payload: { sinhalaText?: string; englishText?: string }) => Promise<boolean>;
  onPromoteToGlossary: (payload: {
    termEn: string;
    termSi: string;
    termTa?: string;
  }) => Promise<boolean>;
  onRefresh: () => void;
  t?: (key: string) => string;
}

export function HitlCacheSection({
  logs,
  isBusy,
  onUpdateCache,
  onDeleteCache,
  onPromoteToGlossary,
  onRefresh,
  t = (k) => k
}: HitlCacheSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editEn, setEditEn] = useState('');
  const [editTa, setEditTa] = useState('');
  const [editContext, setEditContext] = useState('');

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (Array.isArray(logs) ? logs : []).filter((item) => {
      const needsReview = Boolean(item.requires_review ?? item.requiresReview);
      if (onlyNeedsReview && !needsReview) return false;
      if (!q) return true;
      const si = String(item.sinhala_text || item.sinhalaText || '').toLowerCase();
      const en = String(item.english_text || item.englishText || '').toLowerCase();
      const ta = String(item.tamil_text || item.tamilText || '').toLowerCase();
      return si.includes(q) || en.includes(q) || ta.includes(q);
    });
  }, [logs, searchQuery, onlyNeedsReview]);

  const startEdit = (item: any, idx: number) => {
    setEditingIdx(idx);
    setEditEn(item.english_text || item.englishText || '');
    setEditTa(item.tamil_text || item.tamilText || '');
    setEditContext(item.context || 'admin_verified');
  };

  const handleSaveRow = async (item: any) => {
    const si = item.sinhala_text || item.sinhalaText || '';
    if (!si) return;
    const ok = await onUpdateCache({
      sinhalaText: si,
      englishText: editEn.trim(),
      tamilText: editTa.trim(),
      context: editContext.trim() || 'admin_verified'
    });
    if (ok) setEditingIdx(null);
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5 text-left">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <Clock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {t('hitl_translation_cache') || 'Human-in-the-Loop (HITL) Translation Cache'} (
              <span className="tabular-nums">{filteredLogs.length}</span>)
            </h3>
            <p className="text-[11px] text-slate-500">
              {t('hitl_translation_cache_desc') ||
                'Review AI/API cached translations, correct inaccuracies, or promote entries to Tier 1 Priority Glossary.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyNeedsReview}
              onChange={(e) => setOnlyNeedsReview(e.target.checked)}
              className="w-3.5 h-3.5 accent-amber-600 cursor-pointer"
            />
            <span>{t('hitl_only_needs_review') || 'Needs Review Only'}</span>
          </label>

          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search_hitl_cache') || 'Search cached phrases...'}
              className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-normal sm:whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('refresh_btn') || 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Stacked Card List */}
      <div className="md:hidden space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs border border-slate-200/80 rounded-xl bg-slate-50/50">
            {t('no_hitl_entries_found') || 'No cached translation entries found.'}
          </div>
        ) : (
          filteredLogs.slice(0, 100).map((item, idx) => {
            const si = item.sinhala_text || item.sinhalaText || '';
            const en = item.english_text || item.englishText || '';
            const ta = item.tamil_text || item.tamilText || '';
            const conf = Math.round((Number(item.confidence) || 1) * 100);
            const needsReview = Boolean(item.requires_review ?? item.requiresReview);
            const isEditing = editingIdx === idx;

            return (
              <div key={`${si}-${idx}`} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-[11px] font-bold text-slate-700">
                      {conf}%
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        needsReview
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {needsReview
                        ? (t('hitl_needs_review_badge') || 'Needs Review')
                        : (t('hitl_verified_badge') || 'Verified')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveRow(item)}
                          className="h-7 px-2.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 border-0 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>{t('verify_save_btn') || 'Verify'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIdx(null)}
                          className="h-7 px-2 rounded bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center border border-slate-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <>
                        {en && si && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              onPromoteToGlossary({ termEn: en, termSi: si, termTa: ta })
                            }
                            className="h-7 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            title={t('promote_priority_glossary_btn') || 'Promote to Priority Glossary'}
                          >
                            <ArrowUpRight className="w-3 h-3" />
                            <span>{t('promote_short_btn') || 'Glossary'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(item, idx)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 bg-white border border-slate-200 cursor-pointer"
                          title={t('edit_btn') || 'Edit & Verify'}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onDeleteCache({ sinhalaText: si, englishText: en })}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 bg-white border border-slate-200 cursor-pointer"
                          title={t('delete_btn') || 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('sinhala_translation_col') || 'Sinhala Text'}
                    </span>
                    <p className="font-medium text-slate-900 break-words">{si}</p>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                      {t('english_translation_col') || 'English Text'}
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editEn}
                        onChange={(e) => setEditEn(e.target.value)}
                        className="w-full h-8 px-2 rounded border border-indigo-300 bg-white text-xs text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <p className="text-slate-700 break-words">
                        {en || <span className="text-slate-400 italic">—</span>}
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                      {t('tamil_translation_col') || 'Tamil Text'}
                    </span>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editTa}
                        onChange={(e) => setEditTa(e.target.value)}
                        className="w-full h-8 px-2 rounded border border-indigo-300 bg-white text-xs text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <p className="text-slate-700 break-words">
                        {ta || <span className="text-slate-400 italic">—</span>}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto border border-slate-200/80 rounded-xl">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <th className="p-3">{t('sinhala_translation_col') || 'Sinhala Text'}</th>
              <th className="p-3">{t('english_translation_col') || 'English Text'}</th>
              <th className="p-3">{t('tamil_translation_col') || 'Tamil Text'}</th>
              <th className="p-3">{t('confidence_status_col') || 'Confidence / Status'}</th>
              <th className="p-3 text-right">{t('actions_th') || 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400 text-xs">
                  {t('no_hitl_entries_found') || 'No cached translation entries found.'}
                </td>
              </tr>
            ) : (
              filteredLogs.slice(0, 100).map((item, idx) => {
                const si = item.sinhala_text || item.sinhalaText || '';
                const en = item.english_text || item.englishText || '';
                const ta = item.tamil_text || item.tamilText || '';
                const conf = Math.round((Number(item.confidence) || 1) * 100);
                const needsReview = Boolean(item.requires_review ?? item.requiresReview);
                const isEditing = editingIdx === idx;

                return (
                  <tr key={`${si}-${idx}`} className="hover:bg-slate-50/80 transition align-top">
                    <td className="p-3 font-medium text-slate-900 max-w-[220px] break-words">{si}</td>

                    <td className="p-3 text-slate-700 max-w-[240px]">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editEn}
                          onChange={(e) => setEditEn(e.target.value)}
                          className="w-full h-8 px-2 rounded border border-indigo-300 bg-white text-xs text-slate-900 focus:outline-none"
                        />
                      ) : (
                        en || <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    <td className="p-3 text-slate-700 max-w-[220px]">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editTa}
                          onChange={(e) => setEditTa(e.target.value)}
                          className="w-full h-8 px-2 rounded border border-indigo-300 bg-white text-xs text-slate-900 focus:outline-none"
                        />
                      ) : (
                        ta || <span className="text-slate-300 italic">—</span>
                      )}
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums text-[11px] font-bold text-slate-600">
                          {conf}%
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            needsReview
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {needsReview
                            ? (t('hitl_needs_review_badge') || 'Needs Review')
                            : (t('hitl_verified_badge') || 'Verified')}
                        </span>
                      </div>
                    </td>

                    <td className="p-3 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveRow(item)}
                            className="h-7 px-2.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 border-0 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>{t('verify_save_btn') || 'Verify'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingIdx(null)}
                            className="h-7 px-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center border-0 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          {en && si && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                onPromoteToGlossary({ termEn: en, termSi: si, termTa: ta })
                              }
                              className="h-7 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer mr-1"
                              title={t('promote_priority_glossary_btn') || 'Promote to Priority Glossary'}
                            >
                              <ArrowUpRight className="w-3 h-3" />
                              <span>{t('promote_short_btn') || 'Glossary'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEdit(item, idx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 bg-transparent border-0 cursor-pointer"
                            title={t('edit_btn') || 'Edit & Verify'}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onDeleteCache({ sinhalaText: si, englishText: en })}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 bg-transparent border-0 cursor-pointer"
                            title={t('delete_btn') || 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
