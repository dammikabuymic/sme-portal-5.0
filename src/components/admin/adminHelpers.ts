import { adminTranslations } from './adminTranslations';

export function cleanScriptForLang(text: string, lang: 'en' | 'si' | 'ta'): string {
  if (!text) return '';
  if (typeof text !== 'string') return String(text);

  // Check if string is a JSON object like {"en": "...", "si": "..."}
  const trimmed = text.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('{"') && trimmed.endsWith('"}'))) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        const langVal = parsed[lang] || parsed.en || parsed.si || parsed.ta || '';
        if (langVal) return cleanScriptForLang(String(langVal), lang);
      }
    } catch (e) {
      // Not valid JSON
    }
  }

  if (lang === 'en') {
    // Remove any Sinhala (\u0D80-\u0DFF) or Tamil (\u0B80-\u0BFF) scripts and empty brackets
    let cleaned = text
      .replace(/[\u0D80-\u0DFF\u0B80-\u0BFF]+/g, '')
      .replace(/\(\s*\)/g, '')
      .replace(/\[\s*\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned || text;
  }

  if (lang === 'si') {
    if (text.includes('|')) {
      const parts = text.split('|');
      const siPart = parts.find(p => /[\u0D80-\u0DFF]/.test(p));
      if (siPart) return siPart.trim();
    }
  }

  if (lang === 'ta') {
    if (text.includes('|')) {
      const parts = text.split('|');
      const taPart = parts.find(p => /[\u0B80-\u0BFF]/.test(p));
      if (taPart) return taPart.trim();
    }
  }

  return text;
}

export function getT(activeLanguage: 'en' | 'si' | 'ta', customDict?: Record<string, Record<'en' | 'si' | 'ta', string>>) {
  return (key: string): string => {
    let res = '';
    if (customDict && customDict[key] && customDict[key][activeLanguage]) {
      res = customDict[key][activeLanguage];
    } else if (adminTranslations[key]) {
      res = adminTranslations[key][activeLanguage] || adminTranslations[key]['en'] || '';
    } else {
      res = '';
    }
    if (!res) return '';
    return cleanScriptForLang(res, activeLanguage);
  };
}

export function getRenderLocal(activeLanguage: 'en' | 'si' | 'ta') {
  return (val: any): string => {
    if (!val) return '';

    if (typeof val === 'object' && !Array.isArray(val)) {
      const res = val[activeLanguage] || val['en'] || val['si'] || val['ta'] || '';
      return cleanScriptForLang(typeof res === 'string' ? res : String(res || ''), activeLanguage);
    }

    if (typeof val === 'string') {
      return cleanScriptForLang(val, activeLanguage);
    }

    return String(val);
  };
}


