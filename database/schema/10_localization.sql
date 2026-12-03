-- 10_localization.sql: Glossaries, Memory & Translation Cache

CREATE TABLE IF NOT EXISTS glossary (
  id VARCHAR(100) PRIMARY KEY,
  term VARCHAR(255) NOT NULL,
  definition JSONB NOT NULL,
  category VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS translation_glossary (
  id VARCHAR(100) PRIMARY KEY,
  term_si VARCHAR(255) NOT NULL,
  term_en VARCHAR(255) NOT NULL,
  term_ta VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS translation_cache (
  id VARCHAR(100) PRIMARY KEY,
  sinhala_text TEXT NOT NULL,
  english_text TEXT NOT NULL,
  tamil_text TEXT,
  context VARCHAR(100) NOT NULL DEFAULT 'general',
  confidence NUMERIC(5,2) DEFAULT 1.0,
  requires_review BOOLEAN DEFAULT FALSE,
  low_confidence_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_translation_cache_text_ctx UNIQUE (sinhala_text, context)
);

CREATE TABLE IF NOT EXISTS static_translations (
  id VARCHAR(100) PRIMARY KEY,
  key VARCHAR(255) NOT NULL UNIQUE,
  en TEXT NOT NULL,
  si TEXT NOT NULL DEFAULT '',
  ta TEXT
);

CREATE TABLE IF NOT EXISTS translation_memory (
  id VARCHAR(100) PRIMARY KEY,
  language_from VARCHAR(10) NOT NULL,
  language_to VARCHAR(10) NOT NULL,
  source_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  confidence NUMERIC(5,2) NOT NULL,
  source VARCHAR(50) NOT NULL DEFAULT 'manual',
  translation_source VARCHAR(50),
  version INTEGER DEFAULT 1,
  last_sync TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_translation_cache_ctx ON translation_cache(context);
CREATE INDEX IF NOT EXISTS idx_static_translations_key ON static_translations(key);
