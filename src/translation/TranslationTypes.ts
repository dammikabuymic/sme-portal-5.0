export type TranslationSource =
  | 'LOCAL_GLOSSARY'
  | 'LOCAL_MEMORY'
  | 'CENTRAL_REPOSITORY'
  | 'AI_GEMINI'
  | 'FALLBACK';

export interface TranslationMemoryItem {
  id: string;
  language_from: string;
  language_to: string;
  source_text: string;
  translated_text: string;
  translation_source: TranslationSource;
  version: number;
  confidence: number;
  last_sync: string | null;
  created_at: string;
  updated_at: string;
}

export interface TranslationLookupResult {
  translation: string;
  confidence: number;
  requiresReview: boolean;
  reason: string;
  source: TranslationSource;
  version: number;
  matchedTerms?: Array<{ source: string; target: string }>;
  detectedFrom?: 'en' | 'si' | 'ta';
}

export interface CtsStatus {
  enabled: boolean;
  url: string;
  connected: boolean;
  lastSync: string | null;
  version: number;
  queueSize: number;
}

export interface CsrlmpConfigResponse {
  merchantId: string;
  features: {
    translation: boolean;
    seo: boolean;
    aiAssistant: boolean;
  };
  configuration: {
    translation: {
      enabled: boolean;
      timeout: number;
      syncInterval: number;
      retryCount: number;
      apiVersion: string;
      endpoint: string;
    };
  };
}

export interface SystemConfigurationItem {
  config_key: string;
  config_value: string;
  last_updated?: string;
}
