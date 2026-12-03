export type LanguageCode = 'en' | 'si' | 'ta';

export type TranslationMap = { en: string; si?: string; ta?: string };

export type TranslationDictionary = Record<string, TranslationMap>;
