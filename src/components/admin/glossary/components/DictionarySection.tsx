import React, { useState } from 'react';
import { Search, Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import { StoreDatabase } from '../../../../types';

interface DictionarySectionProps {
  db: StoreDatabase;
  isBusy: boolean;
  dictSearchQuery: string;
  setDictSearchQuery: (val: string) => void;
  onSaveDictionary: (payload: {
    action?: 'upsert' | 'delete';
    key: string;
    originalKey?: string;
    en?: string;
    si?: string;
    ta?: string;
  }) => Promise<boolean>;
  t?: (key: string) => string;
}

export function DictionarySection({
  db,
  isBusy,
  dictSearchQuery,
  setDictSearchQuery,
  onSaveDictionary,
  t = (k) => k
}: DictionarySectionProps) {
  const dictionary: Record<string, any> = (db.config as any)?.dictionary || {};

  const [originalKey, setOriginalKey] = useState<string | undefined>(undefined);
  const [entryKey, setEntryKey] = useState('');
  const [entryEn, setEntryEn] = useState('');
  const [entrySi, setEntrySi] = useState('');
  const [entryTa, setEntryTa] = useState('');

  const allKeys = Object.keys(dictionary);
  const filteredKeys = allKeys.filter((key) => {
    if (!dictSearchQuery.trim()) return true;
    const q = dictSearchQuery.trim().toLowerCase();
    const entry = dictionary[key];
    const valStr =
      typeof entry === 'string' ? entry : `${entry?.en || ''} ${entry?.si || ''} ${entry?.ta || ''}`;
    return key.toLowerCase().includes(q) || valStr.toLowerCase().includes(q);
  });

  const resetForm = () => {
    setOriginalKey(undefined);
    setEntryKey('');
    setEntryEn('');
    setEntrySi('');
    setEntryTa('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryKey.trim() || !entryEn.trim()) return;
    const ok = await onSaveDictionary({
      action: 'upsert',
      key: entryKey.trim(),
      originalKey,
      en: entryEn.trim(),
      si: entrySi.trim(),
      ta: entryTa.trim()
    });
    if (ok) resetForm();
  };

  return (
    <div className="space-y-6 text-left">
      {/* Inline Add / Edit Dictionary Key Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {originalKey
                ? (t('edit_dictionary_key_title') || 'Edit System Dictionary Key')
                : (t('add_dictionary_key_title') || 'Add / Update Dictionary String')}
            </h3>
            <p className="text-[11px] text-slate-500">
              {t('dictionary_registry_subtitle') ||
                'Multilingual dictionary strings for UI labels, storefront copy, and notifications.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('key_identifier_col') || 'Key Identifier'} *
            </label>
            <input
              type="text"
              required
              value={entryKey}
              onChange={(e) => setEntryKey(e.target.value)}
              placeholder="e.g. shipping_notice"
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 text-xs font-mono text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('english_translation_col') || 'English'} *
            </label>
            <input
              type="text"
              required
              value={entryEn}
              onChange={(e) => setEntryEn(e.target.value)}
              placeholder="English label..."
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('sinhala_translation_col') || 'Sinhala'}
            </label>
            <input
              type="text"
              value={entrySi}
              onChange={(e) => setEntrySi(e.target.value)}
              placeholder="සිංහල පරිවර්තනය..."
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('tamil_translation_col') || 'Tamil'}
            </label>
            <input
              type="text"
              value={entryTa}
              onChange={(e) => setEntryTa(e.target.value)}
              placeholder="தமிழ் மொழிபெயர்ப்பு..."
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 text-xs text-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {originalKey && (
            <button
              type="button"
              onClick={resetForm}
              className="h-9 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('cancel_btn') || 'Cancel'}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={isBusy || !entryKey.trim() || !entryEn.trim()}
            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-0 transition"
          >
            {originalKey ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>
              {originalKey
                ? (t('update_dictionary_btn') || 'Update Dictionary Entry')
                : (t('save_dictionary_btn') || 'Save Dictionary Entry')}
            </span>
          </button>
        </div>
      </form>

      {/* Registry Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {t('system_dictionary_registry') || 'System Dictionary Registry'} (
              <span className="tabular-nums">{filteredKeys.length}</span> /{' '}
              <span className="tabular-nums">{allKeys.length}</span>{' '}
              {t('glossary_keys_unit') || 'Keys'})
            </h3>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={dictSearchQuery}
              onChange={(e) => setDictSearchQuery(e.target.value)}
              placeholder={t('search_dictionary_keys') || 'Search dictionary keys...'}
              className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Mobile Stacked Card List */}
        <div className="md:hidden space-y-3">
          {filteredKeys.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs border border-slate-200/80 rounded-xl bg-slate-50/50">
              {t('no_dictionary_keys_found') || 'No dictionary keys match your search.'}
            </div>
          ) : (
            filteredKeys.slice(0, 100).map((key) => {
              const entry = dictionary[key];
              const en = typeof entry === 'string' ? entry : entry?.en || '';
              const si = typeof entry === 'string' ? '' : entry?.si || '';
              const ta = typeof entry === 'string' ? '' : entry?.ta || '';
              return (
                <div key={key} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-200/70">
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {t('key_identifier_col') || 'Key Identifier'}
                      </span>
                      <span className="font-bold text-xs text-indigo-900 font-mono break-words">{key}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setOriginalKey(key);
                          setEntryKey(key);
                          setEntryEn(en);
                          setEntrySi(si);
                          setEntryTa(ta);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 bg-white border border-slate-200 cursor-pointer"
                        title={t('edit_btn') || 'Edit'}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onSaveDictionary({ action: 'delete', key })}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 bg-white border border-slate-200 cursor-pointer"
                        title={t('delete_btn') || 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {t('english_translation_col') || 'English Translation'}
                      </span>
                      <p className="text-slate-800 font-medium break-words">{en}</p>
                    </div>
                    <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {t('sinhala_translation_col') || 'Sinhala'}
                        </span>
                        <p className="text-slate-700 break-words">
                          {si || <span className="text-slate-400 italic">{t('none_value_label') || 'None'}</span>}
                        </p>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {t('tamil_translation_col') || 'Tamil'}
                        </span>
                        <p className="text-slate-700 break-words">
                          {ta || <span className="text-slate-400 italic">{t('none_value_label') || 'None'}</span>}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="p-3">{t('key_identifier_col') || 'Key Identifier'}</th>
                <th className="p-3">{t('english_translation_col') || 'English Translation'}</th>
                <th className="p-3">{t('sinhala_translation_col') || 'Sinhala Translation'}</th>
                <th className="p-3">{t('tamil_translation_col') || 'Tamil Translation'}</th>
                <th className="p-3 w-24 text-right">{t('actions_th') || 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredKeys.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 text-xs">
                    {t('no_dictionary_keys_found') || 'No dictionary keys match your search.'}
                  </td>
                </tr>
              ) : (
                filteredKeys.slice(0, 100).map((key) => {
                  const entry = dictionary[key];
                  const en = typeof entry === 'string' ? entry : entry?.en || '';
                  const si = typeof entry === 'string' ? '' : entry?.si || '';
                  const ta = typeof entry === 'string' ? '' : entry?.ta || '';
                  return (
                    <tr key={key} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 font-bold text-indigo-900 font-mono break-words">{key}</td>
                      <td className="p-3 text-slate-700">{en}</td>
                      <td className="p-3 text-slate-700">
                        {si || <span className="text-slate-300 italic">{t('none_value_label') || 'None'}</span>}
                      </td>
                      <td className="p-3 text-slate-700">
                        {ta || <span className="text-slate-300 italic">{t('none_value_label') || 'None'}</span>}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setOriginalKey(key);
                            setEntryKey(key);
                            setEntryEn(en);
                            setEntrySi(si);
                            setEntryTa(ta);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 bg-transparent border-0 cursor-pointer mr-1"
                          title={t('edit_btn') || 'Edit'}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onSaveDictionary({ action: 'delete', key })}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 bg-transparent border-0 cursor-pointer"
                          title={t('delete_btn') || 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
