import React, { useState, useMemo } from 'react';
import {
  Leaf,
  Plus,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  ArrowUpRight
} from 'lucide-react';
import { StoreDatabase } from '../../../../types';

interface BotanicalSectionProps {
  db: StoreDatabase;
  isBusy: boolean;
  onSaveIndustryGlossary: (payload: {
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
  }) => Promise<boolean>;
  t?: (key: string) => string;
  renderLocal?: (val: any) => string;
}

function readLang(val: any, lang: 'en' | 'si' | 'ta'): string {
  if (!val) return '';
  if (typeof val === 'string') return lang === 'en' ? val : '';
  return String(val[lang] || '');
}

export function BotanicalSection({
  db,
  isBusy,
  onSaveIndustryGlossary,
  t = (k) => k,
  renderLocal
}: BotanicalSectionProps) {
  const glossaries: any[] = useMemo(() => {
    if (Array.isArray(db.glossary)) return db.glossary;
    if (Array.isArray((db.config as any)?.glossary)) return (db.config as any).glossary;
    return [];
  }, [db.glossary, db.config]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [termEn, setTermEn] = useState('');
  const [termSi, setTermSi] = useState('');
  const [termTa, setTermTa] = useState('');
  const [scientificName, setScientificName] = useState('');
  const [category, setCategory] = useState('Spices & Botanicals');
  const [definitionEn, setDefinitionEn] = useState('');
  const [definitionSi, setDefinitionSi] = useState('');
  const [definitionTa, setDefinitionTa] = useState('');
  const [syncToPriorityGlossary, setSyncToPriorityGlossary] = useState(true);

  const categories = useMemo(() => {
    const set = new Set<string>();
    glossaries.forEach((g) => {
      if (g.category) set.add(String(g.category));
    });
    return ['ALL', ...Array.from(set).sort()];
  }, [glossaries]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return glossaries.filter((g) => {
      if (selectedCategory !== 'ALL' && (g.category || '') !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        readLang(g.term, 'en'),
        readLang(g.term, 'si') || g.term_si || '',
        readLang(g.term, 'ta') || g.term_ta || '',
        g.scientificName || '',
        g.category || '',
        readLang(g.definition, 'en')
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [glossaries, searchQuery, selectedCategory]);

  const resetForm = () => {
    setEditingId(undefined);
    setTermEn('');
    setTermSi('');
    setTermTa('');
    setScientificName('');
    setCategory('Spices & Botanicals');
    setDefinitionEn('');
    setDefinitionSi('');
    setDefinitionTa('');
    setSyncToPriorityGlossary(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termEn.trim()) return;
    const ok = await onSaveIndustryGlossary({
      action: 'upsert',
      id: editingId,
      termEn: termEn.trim(),
      termSi: termSi.trim(),
      termTa: termTa.trim(),
      scientificName: scientificName.trim(),
      category: category.trim() || 'General',
      definitionEn: definitionEn.trim(),
      definitionSi: definitionSi.trim(),
      definitionTa: definitionTa.trim(),
      syncToPriorityGlossary
    });
    if (ok) resetForm();
  };

  const startEdit = (g: any) => {
    setEditingId(g.id);
    setTermEn(readLang(g.term, 'en'));
    setTermSi(readLang(g.term, 'si') || g.term_si || '');
    setTermTa(readLang(g.term, 'ta') || g.term_ta || '');
    setScientificName(g.scientificName || '');
    setCategory(g.category || 'General');
    setDefinitionEn(readLang(g.definition, 'en'));
    setDefinitionSi(readLang(g.definition, 'si'));
    setDefinitionTa(readLang(g.definition, 'ta'));
  };

  return (
    <div className="space-y-6 text-left">
      {/* Add / Edit Industry Terminology Entry */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Leaf className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                {editingId
                  ? (t('edit_industry_term_title') || 'Edit Industry Terminology Entry')
                  : (t('add_industry_term_title') || 'Add Industry & Domain Terminology')}
              </h3>
              <p className="text-[11px] text-slate-500">
                {t('industry_terminology_desc') ||
                  'Define domain-specific words, botanical/industry grades, and localized definitions.'}
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={syncToPriorityGlossary}
              onChange={(e) => setSyncToPriorityGlossary(e.target.checked)}
              className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
            />
            <span>{t('sync_to_priority_glossary_lbl') || 'Sync to Priority Term Glossary'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('english_term_label') || 'English Word / Term'} *
            </label>
            <input
              type="text"
              required
              value={termEn}
              onChange={(e) => setTermEn(e.target.value)}
              placeholder="e.g. Alba Grade Cinnamon"
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('sinhala_term_label') || 'Sinhala Equivalent (සිංහල)'}
            </label>
            <input
              type="text"
              value={termSi}
              onChange={(e) => setTermSi(e.target.value)}
              placeholder="e.g. ඇල්බා ශ්‍රේණියේ කුරුඳු"
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('tamil_term_label') || 'Tamil Equivalent (தமிழ்)'}
            </label>
            <input
              type="text"
              value={termTa}
              onChange={(e) => setTermTa(e.target.value)}
              placeholder="e.g. ஆல்பா தர இலவங்கப்பட்டை"
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('category_label') || 'Category / Sector'}
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Spices, Tea, Ayurveda, Logistics"
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('scientific_ref_label') || 'Technical / Botanical Reference (Optional)'}
            </label>
            <input
              type="text"
              value={scientificName}
              onChange={(e) => setScientificName(e.target.value)}
              placeholder="e.g. Cinnamomum verum"
              className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('definition_en_label') || 'Definition (English)'}
            </label>
            <textarea
              rows={2}
              value={definitionEn}
              onChange={(e) => setDefinitionEn(e.target.value)}
              placeholder="Brief domain definition..."
              className="w-full p-2.5 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('definition_si_label') || 'Definition (Sinhala)'}
            </label>
            <textarea
              rows={2}
              value={definitionSi}
              onChange={(e) => setDefinitionSi(e.target.value)}
              placeholder="සිංහල විස්තරය..."
              className="w-full p-2.5 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {t('definition_ta_label') || 'Definition (Tamil)'}
            </label>
            <textarea
              rows={2}
              value={definitionTa}
              onChange={(e) => setDefinitionTa(e.target.value)}
              placeholder="தமிழ் விளக்கம்..."
              className="w-full p-2.5 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none resize-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {editingId && (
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
            disabled={isBusy || !termEn.trim()}
            className="h-9 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-0 transition"
          >
            {editingId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>
              {editingId
                ? (t('update_industry_term_btn') || 'Update Industry Term')
                : (t('save_industry_term_btn') || 'Save Industry Term')}
            </span>
          </button>
        </div>
      </form>

      {/* Industry Terminology Directory */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
            <h3 className="text-sm font-extrabold text-slate-900">
              {t('industry_terminology_glossary') || 'Industry / Sector Terminology Glossary'} (
              <span className="tabular-nums">{filteredItems.length}</span>{' '}
              {t('glossary_terms_unit') || 'Terms'})
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {categories.length > 2 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? (t('all_categories_opt') || 'All Categories') : cat}
                  </option>
                ))}
              </select>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('search_industry_terms') || 'Search terminology...'}
                className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
            {t('no_industry_terms_found') || 'No industry terminology entries match your filter.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((g: any) => {
              const enTerm = readLang(g.term, 'en');
              const siTerm = readLang(g.term, 'si') || g.term_si || '';
              const taTerm = readLang(g.term, 'ta') || g.term_ta || '';
              const defText = renderLocal ? renderLocal(g.definition) : readLang(g.definition, 'en');

              return (
                <div
                  key={g.id || enTerm}
                  className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded">
                        {g.category || 'General'}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(g)}
                          className="p-1 rounded text-slate-500 hover:text-indigo-700 hover:bg-white bg-transparent border-0 cursor-pointer"
                          title={t('edit_btn') || 'Edit'}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onSaveIndustryGlossary({ action: 'delete', id: g.id })}
                          className="p-1 rounded text-slate-500 hover:text-rose-700 hover:bg-white bg-transparent border-0 cursor-pointer"
                          title={t('delete_btn') || 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs font-extrabold text-slate-900">{enTerm}</p>
                    <p className="text-xs font-medium text-emerald-800">
                      {siTerm || <span className="text-slate-400 italic">No Sinhala</span>}
                      {taTerm ? ` · ${taTerm}` : ''}
                    </p>
                    {g.scientificName && (
                      <p className="text-[11px] font-mono text-slate-500 italic">{g.scientificName}</p>
                    )}
                    {defText && <p className="text-xs text-slate-600 line-clamp-2">{defText}</p>}
                  </div>

                  {(siTerm || taTerm) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        onSaveIndustryGlossary({
                          action: 'upsert',
                          id: g.id,
                          termEn: enTerm,
                          termSi: siTerm,
                          termTa: taTerm,
                          scientificName: g.scientificName || '',
                          category: g.category || 'General',
                          definitionEn: readLang(g.definition, 'en'),
                          definitionSi: readLang(g.definition, 'si'),
                          definitionTa: readLang(g.definition, 'ta'),
                          syncToPriorityGlossary: true
                        })
                      }
                      className="w-full min-h-8 h-auto py-1.5 px-2.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-bold text-slate-700 hover:text-emerald-800 inline-flex items-center justify-center gap-1 cursor-pointer transition whitespace-normal sm:whitespace-nowrap text-center"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('promote_priority_glossary_btn') || 'Promote to Priority Glossary'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
