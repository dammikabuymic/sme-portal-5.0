import React, { createContext, useContext } from 'react';
import { enTranslations } from '../locales/en';
import { siTranslations } from '../locales/si';
import { taTranslations } from '../locales/ta';

export type PublicLang = 'en' | 'si' | 'ta';

// Synchronously merged public translations so EN/SI/TA switch renders instantaneously with zero flash
export const PUBLIC_TRANSLATIONS: Record<string, Record<PublicLang, string>> = {};

const allKeys = new Set([
  ...Object.keys(enTranslations),
  ...Object.keys(siTranslations),
  ...Object.keys(taTranslations)
]);

for (const key of allKeys) {
  const enVal = enTranslations[key] || key;
  PUBLIC_TRANSLATIONS[key] = {
    en: enVal,
    si: siTranslations[key] || enVal,
    ta: taTranslations[key] || enVal
  };
}

/**
 * Retained for API compatibility; language packs are now synchronously hydrated at startup.
 */
export async function loadLanguagePack(_lang: 'si' | 'ta'): Promise<void> {
  return Promise.resolve();
}

export function tPublic(key: string, lang: PublicLang = 'en', vars?: Record<string, string | number>): string {
  const entry = PUBLIC_TRANSLATIONS[key];
  let result = entry?.[lang] || entry?.en || '';
  if (vars && result) {
    for (const [k, v] of Object.entries(vars)) {
      result = result.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return result;
}

export function detectLangFromRenderLocal(
  renderLocal?: (val: any) => string,
  fallback: PublicLang = 'en'
): PublicLang {
  if (typeof renderLocal === 'function') {
    try {
      const probed = renderLocal({ en: 'en', si: 'si', ta: 'ta' });
      if (probed === 'en' || probed === 'si' || probed === 'ta') {
        return probed;
      }
    } catch {}
  }
  return fallback;
}

const PublicLanguageContext = createContext<PublicLang>('en');

export function PublicLanguageProvider({ lang, children }: { lang: PublicLang; children: React.ReactNode }) {
  return React.createElement(PublicLanguageContext.Provider, { value: lang }, children);
}

export function usePublicTranslation(overrideLang?: PublicLang, renderLocal?: (val: any) => string) {
  const ctxLang = useContext(PublicLanguageContext);
  const lang: PublicLang = overrideLang || (renderLocal ? detectLangFromRenderLocal(renderLocal, ctxLang) : ctxLang) || 'en';
  const t = (key: string, vars?: Record<string, string | number>) => tPublic(key, lang, vars);
  return { lang, t };
}
