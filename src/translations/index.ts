import { adminCoreTranslations } from './adminCore';
import { adminTranslations as fullAdminTranslations } from '../components/admin/adminTranslations';
import { LanguageCode, TranslationDictionary } from './types';

// Merge domain translations cleanly
export const adminTranslations: TranslationDictionary = {
  ...fullAdminTranslations,
  ...adminCoreTranslations
};

/**
 * Fast, cached translation helper with fallback
 */
export function getT(activeLang: LanguageCode) {
  return (key: string): string => {
    const entry = adminTranslations[key];
    if (!entry) return key;
    return entry[activeLang] || entry['en'] || key;
  };
}
