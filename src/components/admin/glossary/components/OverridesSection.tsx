import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Plus,
  Search,
  Edit2,
  Trash2,
  FlaskConical,
  Sparkles,
  Check,
  X,
  BookOpen
} from 'lucide-react';
import { StoreDatabase } from '../../../../types';

interface OverridesSectionProps {
  db: StoreDatabase;
  isBusy: boolean;
  isTranslating: boolean;
  onSaveOverride: (payload: {
    id?: string;
    termEn: string;
    termSi: string;
    termTa?: string;
    originalTermEn?: string;
    originalTermSi?: string;
  }) => Promise<boolean>;
  onDeleteOverride: (payload: { id?: string; termSi?: string; termEn?: string }) => Promise<boolean>;
  onTestTranslation: (payload: {
    text: string;
    targetLang: 'en' | 'si' | 'ta';
    isNameField?: boolean;
  }) => Promise<any>;
  renderLocal?: (val: any) => string;
  t?: (key: string) => string;
}

export function OverridesSection({
  db,
  isBusy,
  isTranslating,
  onSaveOverride,
  onDeleteOverride,
  onTestTranslation,
  t = (k) => k
}: OverridesSectionProps) {
  const rules = Array.isArray(db.translationGlossary) ? db.translationGlossary : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [originalEn, setOriginalEn] = useState<string | undefined>(undefined);
  const [originalSi, setOriginalSi] = useState<string | undefined>(undefined);
  const [termEn, setTermEn] = useState('');
  const [termSi, setTermSi] = useState('');
  const [termTa, setTermTa] = useState('');

  // Live pipeline tester state
  const [testInput, setTestInput] = useState('');
  const [testTargetLang, setTestTargetLang] = useState<'si' | 'ta' | 'en'>('si');
  const [testResult, setTestResult] = useState<any>(null);

  // Extract selectable store terms from products, categories, and industry glossary
  const selectableTerms = useMemo(() => {
    const map = new Map<string, { en: string; si: string; ta: string; source: string }>();
    const addCandidate = (en?: string, si?: string, ta?: string, source = 'Store') => {
      const cleanEn = (en || '').trim();
      if (!cleanEn || cleanEn.length > 80) return;
      const key = cleanEn.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          en: cleanEn,
          si: (si || '').trim(),
          ta: (ta || '').trim(),
          source
        });
      }
    };

    (db.products || []).forEach((p: any) => {
      const n = typeof p.name === 'object' ? p.name : { en: p.name };
      addCandidate(n?.en, n?.si, n?.ta, 'Product');
    });
    (db.categories || []).forEach((c: any) => {
      const n = typeof c.name === 'object' ? c.name : { en: c.name };
      addCandidate(n?.en, n?.si, n?.ta, 'Category');
    });
    (db.glossary || []).forEach((g: any) => {
      const termObj = typeof g.term === 'object' ? g.term : { en: g.term };
      addCandidate(termObj?.en, termObj?.si || g.term_si, termObj?.ta || g.term_ta, 'Industry');
    });

    return Array.from(map.values()).slice(0, 80);
  }, [db.products, db.categories, db.glossary]);

  const filteredRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rules;
    return rules.filter(
      (r: any) =>
        (r.term_en || '').toLowerCase().includes(q) ||
        (r.term_si || '').toLowerCase().includes(q) ||
        (r.term_ta || '').toLowerCase().includes(q)
    );
  }, [rules, searchQuery]);

  const resetForm = () => {
    setEditingId(undefined);
    setOriginalEn(undefined);
    setOriginalSi(undefined);
    setTermEn('');
    setTermSi('');
    setTermTa('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termEn.trim() || (!termSi.trim() && !termTa.trim())) return;
    const ok = await onSaveOverride({
      id: editingId,
      termEn: termEn.trim(),
      termSi: termSi.trim(),
      termTa: termTa.trim(),
      originalTermEn: originalEn,
      originalTermSi: originalSi
    });
    if (ok) resetForm();
  };

  const handleSuggestDraft = async () => {
    if (!termEn.trim()) return;
    if (!termSi.trim()) {
      const resSi = await onTestTranslation({ text: termEn.trim(), targetLang: 'si', isNameField: true });
      if (resSi?.translation) setTermSi(resSi.translation);
    }
    if (!termTa.trim()) {
      const resTa = await onTestTranslation({ text: termEn.trim(), targetLang: 'ta', isNameField: true });
      if (resTa?.translation) setTermTa(resTa.translation);
    }
  };

  const handleRunTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testInput.trim()) return;
    const data = await onTestTranslation({
      text: testInput.trim(),
      targetLang: testTargetLang,
      isNameField: true
    });
    if (data) setTestResult(data);
  };

  const tierLabel = (source?: string) => {
    if (source === 'LOCAL_GLOSSARY') return 'TIER 1: ADMIN GLOSSARY';
    if (source === 'LOCAL_MEMORY') return 'TIER 2: HITL CACHE';
    if (source === 'CENTRAL_REPOSITORY') return 'TIER 3: CTS';
    if (source === 'AI_GEMINI') return 'TIER 4: GEMINI AI';
    return 'TIER 4: GOOGLE TRANSLATE API';
  };

  return (
    <div className="space-y-6 text-left">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Add / Edit Priority Glossary Rule */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {editingId || originalEn
                    ? (t('edit_glossary_rule_title') || 'Edit Priority Glossary Rule')
                    : (t('add_glossary_rule_title') || 'Add Authoritative Word / Term Translation')}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {t('localized_term_overrides_desc') ||
                    'Checked FIRST across the entire store before Gemini AI or Google Translate API.'}
                </p>
              </div>
            </div>

            {selectableTerms.length > 0 && (
              <div className="w-full sm:w-auto sm:shrink-0">
                <select
                  value=""
                  onChange={(e) => {
                    const chosen = selectableTerms.find((item) => item.en === e.target.value);
                    if (chosen) {
                      setEditingId(undefined);
                      setOriginalEn(undefined);
                      setOriginalSi(undefined);
                      setTermEn(chosen.en);
                      setTermSi(chosen.si);
                      setTermTa(chosen.ta);
                    }
                  }}
                  aria-label="Pick existing term from store"
                  className="w-full sm:w-auto h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-500 sm:max-w-[210px]"
                >
                  <option value="">
                    {t('pick_existing_term_opt') || 'Pick term from catalog...'}
                  </option>
                  {selectableTerms.map((item) => (
                    <option key={item.en} value={item.en}>
                      [{item.source}] {item.en}
                    </option>
                  ))}
                </select>
              </div>
            )}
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
                placeholder="e.g. Ceylon Cinnamon"
                className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {t('sinhala_term_label') || 'Sinhala Equivalent (සිංහල)'} *
              </label>
              <input
                type="text"
                value={termSi}
                onChange={(e) => setTermSi(e.target.value)}
                placeholder="e.g. සිලෝන් කුරුඳු"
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
                placeholder="e.g. சிலோன் இலவங்கப்பட்டை"
                className="w-full h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-500 text-xs text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={!termEn.trim() || isTranslating}
              onClick={handleSuggestDraft}
              className="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>{t('auto_suggest_missing_btn') || 'Auto-Suggest Missing Script'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {(editingId || originalEn) && (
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
                disabled={isBusy || !termEn.trim() || (!termSi.trim() && !termTa.trim())}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border-0 transition"
              >
                {editingId || originalEn ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('update_glossary_rule_btn') || 'Update Glossary Rule'}</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t('save_glossary_rule_btn') || 'Save to Priority Glossary'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Live Priority Pipeline Tester */}
        <form
          onSubmit={handleRunTest}
          className="xl:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <FlaskConical className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {t('live_pipeline_tester_title') || 'Live Translation Priority Tester'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {t('live_pipeline_tester_desc') ||
                    'Verify that your glossary terms resolve before Gemini or Google API.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder={t('test_phrase_placeholder') || 'Type a word or product title to test...'}
                className="flex-1 h-9 px-3 rounded-lg bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-500 text-xs text-slate-900 focus:outline-none"
              />
              <select
                value={testTargetLang}
                onChange={(e) => setTestTargetLang(e.target.value as 'si' | 'ta' | 'en')}
                className="h-9 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="si">සිංහල (si)</option>
                <option value="ta">தமிழ் (ta)</option>
                <option value="en">English (en)</option>
              </select>
              <button
                type="submit"
                disabled={isTranslating || !testInput.trim()}
                className="h-9 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold whitespace-normal sm:whitespace-nowrap cursor-pointer border-0 transition"
              >
                {isTranslating ? (t('testing_btn') || 'Testing...') : (t('test_btn') || 'Test')}
              </button>
            </div>
          </div>

          {testResult ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                    testResult.source === 'LOCAL_GLOSSARY'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                  }`}
                >
                  {tierLabel(testResult.source)}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {Math.round((Number(testResult.confidence) || 1) * 100)}% conf.
                </span>
              </div>
              <p className="text-sm font-bold text-slate-900 break-words">
                {testResult.translation || '—'}
              </p>
              {Array.isArray(testResult.matchedTerms) && testResult.matchedTerms.length > 0 && (
                <p className="text-[11px] text-emerald-700 font-medium">
                  Glossary applied:{' '}
                  {testResult.matchedTerms.map((m: any) => `${m.source} -> ${m.target}`).join(', ')}
                </p>
              )}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-50/70 border border-dashed border-slate-200 text-[11px] text-slate-400">
              {t('tester_idle_hint') ||
                'Enter any term or phrase above and click Test to inspect the exact translation tier and glossary match.'}
            </div>
          )}
        </form>
      </div>

      {/* Authoritative Term Overrides Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-slate-600 shrink-0" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                {t('localized_term_overrides') || 'Authoritative Term Translation Rules'} (
                <span className="tabular-nums">{rules.length}</span>)
              </h3>
              <p className="text-[11px] text-slate-500">
                {t('glossary_rules_table_desc') ||
                  'Exact words and phrases guaranteed to override machine translation across products, categories, and CMS.'}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search_glossary_terms') || 'Search English, Sinhala, or Tamil terms...'}
              className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Mobile Stacked Card List */}
        <div className="md:hidden space-y-3">
          {filteredRules.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs border border-slate-200/80 rounded-xl bg-slate-50/50">
              {t('no_glossary_rules_found') ||
                'No matching glossary rules yet. Add a word above to enforce exact translations.'}
            </div>
          ) : (
            filteredRules.map((rule: any, idx: number) => (
              <div
                key={rule.id || `${rule.term_en}-${idx}`}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-200/70">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('english_translation_col') || 'English Term'}
                    </span>
                    <span className="font-bold text-slate-900 break-words">{rule.term_en}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(rule.id);
                        setOriginalEn(rule.term_en);
                        setOriginalSi(rule.term_si);
                        setTermEn(rule.term_en || '');
                        setTermSi(rule.term_si || '');
                        setTermTa(rule.term_ta || '');
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 bg-white border border-slate-200 cursor-pointer transition"
                      title={t('edit_btn') || 'Edit'}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        onDeleteOverride({
                          id: rule.id,
                          termSi: rule.term_si,
                          termEn: rule.term_en
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 bg-white border border-slate-200 cursor-pointer transition"
                      title={t('delete_btn') || 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('sinhala_translation_col') || 'Sinhala Translation'}
                    </span>
                    <p className="text-slate-700 font-medium break-words">
                      {rule.term_si || <span className="text-slate-400 italic">—</span>}
                    </p>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('tamil_translation_col') || 'Tamil Translation'}
                    </span>
                    <p className="text-slate-700 font-medium break-words">
                      {rule.term_ta || <span className="text-slate-400 italic">—</span>}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                <th className="p-3">{t('english_translation_col') || 'English Term'}</th>
                <th className="p-3">{t('sinhala_translation_col') || 'Sinhala Translation'}</th>
                <th className="p-3">{t('tamil_translation_col') || 'Tamil Translation'}</th>
                <th className="p-3 w-28 text-right">{t('actions_th') || 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRules.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-400 text-xs">
                    {t('no_glossary_rules_found') ||
                      'No matching glossary rules yet. Add a word above to enforce exact translations.'}
                  </td>
                </tr>
              ) : (
                filteredRules.map((rule: any, idx: number) => (
                  <tr key={rule.id || `${rule.term_en}-${idx}`} className="hover:bg-slate-50/80 transition">
                    <td className="p-3 font-bold text-slate-900">{rule.term_en}</td>
                    <td className="p-3 text-slate-700 font-medium">
                      {rule.term_si || <span className="text-slate-300 italic">—</span>}
                    </td>
                    <td className="p-3 text-slate-700 font-medium">
                      {rule.term_ta || <span className="text-slate-300 italic">—</span>}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(rule.id);
                          setOriginalEn(rule.term_en);
                          setOriginalSi(rule.term_si);
                          setTermEn(rule.term_en || '');
                          setTermSi(rule.term_si || '');
                          setTermTa(rule.term_ta || '');
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 bg-transparent border-0 cursor-pointer transition mr-1"
                        title={t('edit_btn') || 'Edit'}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          onDeleteOverride({
                            id: rule.id,
                            termSi: rule.term_si,
                            termEn: rule.term_en
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 bg-transparent border-0 cursor-pointer transition"
                        title={t('delete_btn') || 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

