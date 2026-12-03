import { StoreDatabase, TranslationGlossaryItem } from '../../types';

export interface GlossaryEntryNormalized {
  id?: string;
  en: string;
  si: string;
  ta: string;
  priority: number; // 1 = explicit translationGlossary override, 2 = industry glossary
}

export interface GlossaryMatchResult {
  exact: boolean;
  translation: string;
  tier: 'glossary' | 'glossary_tokens' | 'none';
  matchedTerms: Array<{ source: string; target: string }>;
}

export function detectLanguageScript(text: string): 'si' | 'ta' | 'en' {
  if (/[\u0D80-\u0DFF]/.test(text)) return 'si';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  return 'en';
}

export function collectGlossaryEntries(db?: Partial<StoreDatabase> | any): GlossaryEntryNormalized[] {
  const entries: GlossaryEntryNormalized[] = [];
  if (!db) return entries;

  if (Array.isArray(db.translationGlossary)) {
    for (const item of db.translationGlossary as TranslationGlossaryItem[]) {
      const en = String(item?.term_en || '').trim();
      const si = String(item?.term_si || '').trim();
      const ta = String(item?.term_ta || '').trim();
      if (en || si || ta) {
        entries.push({
          id: (item as any).id,
          en,
          si,
          ta,
          priority: 1
        });
      }
    }
  }

  if (Array.isArray(db.glossary)) {
    for (const g of db.glossary) {
      if (!g) continue;
      let en = '';
      let si = '';
      let ta = '';
      if (typeof g.term === 'object' && g.term !== null) {
        en = String(g.term.en || '').trim();
        si = String(g.term.si || '').trim();
        ta = String(g.term.ta || '').trim();
      } else if (typeof g.term === 'string') {
        en = g.term.trim();
      }
      if (!si && g.term_si) si = String(g.term_si).trim();
      if (!ta && g.term_ta) ta = String(g.term_ta).trim();
      if (en && (si || ta)) {
        entries.push({
          id: g.id,
          en,
          si,
          ta,
          priority: 2
        });
      }
    }
  }

  const dict = db?.config?.dictionary;
  if (dict && typeof dict === 'object' && !Array.isArray(dict)) {
    for (const val of Object.values(dict)) {
      if (val && typeof val === 'object') {
        const en = String((val as any).en || '').trim();
        const si = String((val as any).si || '').trim();
        const ta = String((val as any).ta || '').trim();
        if (en && (si || ta)) {
          entries.push({ en, si, ta, priority: 3 });
        }
      }
    }
  }

  return entries.sort((a, b) => a.priority - b.priority);
}

function getFieldForLang(entry: GlossaryEntryNormalized, lang: 'en' | 'si' | 'ta'): string {
  if (lang === 'en') return entry.en;
  if (lang === 'si') return entry.si;
  return entry.ta;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTermRegex(term: string, global = false): RegExp {
  const escaped = escapeRegExp(term);
  const startsAscii = /^[A-Za-z0-9]/.test(term);
  const endsAscii = /[A-Za-z0-9]$/.test(term);
  const prefix = startsAscii ? '(?<![A-Za-z0-9])' : '';
  const suffix = endsAscii ? '(?![A-Za-z0-9])' : '';
  return new RegExp(`${prefix}${escaped}${suffix}`, global ? 'gi' : 'i');
}

export function lookupGlossaryFirst(
  text: string,
  fromLang: 'en' | 'si' | 'ta',
  targetLang: 'en' | 'si' | 'ta',
  db?: Partial<StoreDatabase> | any
): GlossaryMatchResult {
  const trimmed = (text || '').trim();
  if (!trimmed || fromLang === targetLang) {
    return { exact: false, translation: '', tier: 'none', matchedTerms: [] };
  }

  const entries = collectGlossaryEntries(db);
  if (entries.length === 0) {
    return { exact: false, translation: '', tier: 'none', matchedTerms: [] };
  }

  const normalizedInput = trimmed.toLowerCase();

  // 1. Exact full-text match (check fromLang field first, then any language field)
  for (const entry of entries) {
    const srcVal = getFieldForLang(entry, fromLang);
    const tgtVal = getFieldForLang(entry, targetLang);
    if (srcVal && tgtVal && srcVal.toLowerCase() === normalizedInput) {
      return {
        exact: true,
        translation: tgtVal,
        tier: 'glossary',
        matchedTerms: [{ source: srcVal, target: tgtVal }]
      };
    }
  }

  for (const entry of entries) {
    const tgtVal = getFieldForLang(entry, targetLang);
    if (!tgtVal) continue;
    const anyMatch = [entry.en, entry.si, entry.ta].some(
      (v) => v && v.toLowerCase() === normalizedInput
    );
    if (anyMatch) {
      return {
        exact: true,
        translation: tgtVal,
        tier: 'glossary',
        matchedTerms: [{ source: trimmed, target: tgtVal }]
      };
    }
  }

  // 2. Delimited list / multi-token exact composition (e.g. "Cinnamon, Black Pepper")
  if (/[,|/]/.test(trimmed)) {
    const separator = trimmed.includes('|') ? ' | ' : ', ';
    const tokens = trimmed.split(/[,|/]+/).map((t) => t.trim()).filter(Boolean);
    if (tokens.length > 1) {
      const out: string[] = [];
      const matched: Array<{ source: string; target: string }> = [];
      let allMatched = true;
      for (const tok of tokens) {
        const sub = lookupGlossaryFirst(tok, fromLang, targetLang, db);
        if (sub.exact && sub.translation) {
          out.push(sub.translation);
          matched.push(...sub.matchedTerms);
        } else {
          allMatched = false;
          break;
        }
      }
      if (allMatched && out.length === tokens.length) {
        return {
          exact: true,
          translation: out.join(separator),
          tier: 'glossary_tokens',
          matchedTerms: matched
        };
      }
    }
  }

  // 3. Longest-first phrase/word scanning within text
  const candidates = entries
    .map((e) => ({
      source: getFieldForLang(e, fromLang),
      target: getFieldForLang(e, targetLang),
      priority: e.priority
    }))
    .filter((c) => c.source && c.target)
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return b.source.length - a.source.length;
    });

  const matchedTerms: Array<{ source: string; target: string }> = [];
  let residual = trimmed;

  for (const cand of candidates) {
    const rx = buildTermRegex(cand.source, true);
    if (rx.test(residual)) {
      if (!matchedTerms.some((m) => m.source.toLowerCase() === cand.source.toLowerCase())) {
        matchedTerms.push({ source: cand.source, target: cand.target });
      }
      residual = residual.replace(rx, ' ');
    }
  }

  // If 100% of words were covered by glossary terms (no remaining alpha/unicode words), compose directly
  const remainingWords = residual.replace(/[\s,.;:!?()[\]{}"'\-–—0-9]+/g, '').trim();
  if (matchedTerms.length > 0 && remainingWords.length === 0) {
    let composed = trimmed;
    for (const m of matchedTerms) {
      composed = composed.replace(buildTermRegex(m.source, true), m.target);
    }
    return {
      exact: true,
      translation: composed.replace(/\s+/g, ' ').trim(),
      tier: 'glossary_tokens',
      matchedTerms
    };
  }

  return {
    exact: false,
    translation: '',
    tier: 'none',
    matchedTerms
  };
}

export function protectGlossaryTermsForFallback(
  text: string,
  matchedTerms: Array<{ source: string; target: string }>
): { protectedText: string; restore: (translated: string) => string } {
  if (!matchedTerms.length) {
    return { protectedText: text, restore: (t) => t };
  }
  let protectedText = text;
  const tokens: Array<{ marker: string; idx: number; target: string }> = [];
  matchedTerms.forEach((m, idx) => {
    const marker = `[[GLS${idx}]]`;
    const rx = buildTermRegex(m.source, true);
    if (rx.test(protectedText)) {
      protectedText = protectedText.replace(rx, marker);
      tokens.push({ marker, idx, target: m.target });
    }
  });

  const restore = (translated: string): string => {
    let output = translated;
    for (const tok of tokens) {
      const rx = new RegExp(`\\[\\[\\s*GLS\\s*${tok.idx}\\s*\\]\\]`, 'gi');
      output = output.replace(rx, tok.target);
    }
    return output;
  };

  return { protectedText, restore };
}
