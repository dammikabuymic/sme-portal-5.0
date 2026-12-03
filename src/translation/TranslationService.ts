import { TranslationMemory } from './TranslationMemory';
import { TranslationApi } from './TranslationApi';
import { TranslationQueue } from './TranslationQueue';
import { TranslationLookupResult, TranslationSource } from './TranslationTypes';
import { SystemConfig } from './SystemConfig';

// Import low-level translators & glossary-first lookup engine
import {
  translateSinhalaToTarget,
  translateEnglishToTarget,
  detectLanguageScript,
  lookupGlossaryFirst
} from '../server/translator';

function respectsGlossaryTerms(
  candidateText: string,
  matchedTerms: Array<{ source: string; target: string }>
): boolean {
  if (!matchedTerms || matchedTerms.length === 0) return true;
  const lower = (candidateText || '').toLowerCase();
  return matchedTerms.every((m) => !m.target || lower.includes(m.target.toLowerCase()));
}

export class TranslationService {
  /**
   * Main translate function enforcing Glossary-First priority:
   * 1. Admin Translation Glossary & Industry Terminology
   * 2. Verified HITL Cache / Local Translation Memory (verified against glossary rules)
   * 3. Central Translation Service (CTS) (verified against glossary rules)
   * 4. Gemini AI / Protected Google Translate HTTP API
   */
  public static async translate(
    text: string,
    targetLang: 'en' | 'ta' | 'si',
    isNameField: boolean = false,
    customContext: string = '',
    db: any,
    saveDbCallback: () => void = () => {}
  ): Promise<TranslationLookupResult> {
    if (!text || !text.trim()) {
      return {
        translation: '',
        confidence: 1.0,
        requiresReview: false,
        reason: '',
        source: 'FALLBACK',
        version: 1,
      };
    }

    const trimmed = text.trim();
    const fromLang = detectLanguageScript(trimmed);
    const toLang = targetLang;

    if (fromLang === toLang) {
      return {
        translation: trimmed,
        confidence: 1.0,
        requiresReview: false,
        reason: 'Source and target languages match',
        source: 'LOCAL_GLOSSARY',
        version: 1,
        detectedFrom: fromLang,
      };
    }

    // ==========================================
    // 1. Check Admin Glossary & Industry Terminology FIRST
    // ==========================================
    const glossaryHit = lookupGlossaryFirst(trimmed, fromLang, toLang, db);
    if (glossaryHit.exact && glossaryHit.translation) {
      return {
        translation: glossaryHit.translation,
        confidence: 1.0,
        requiresReview: false,
        reason: `Matched Admin Glossary (${glossaryHit.tier})`,
        source: 'LOCAL_GLOSSARY',
        version: 1,
        matchedTerms: glossaryHit.matchedTerms,
        detectedFrom: fromLang,
      };
    }

    // ==========================================
    // 2. Check Verified HITL Translation Cache & Translation Memory
    // ==========================================
    if (Array.isArray(db?.translationCache)) {
      const normInput = trimmed.toLowerCase();
      const cacheEntry = db.translationCache.find((c: any) => {
        if (!c || c.requires_review) return false;
        if (fromLang === 'si' && c.sinhala_text?.trim().toLowerCase() === normInput) return true;
        if (fromLang === 'en' && c.english_text?.trim().toLowerCase() === normInput) return true;
        if (fromLang === 'ta' && c.tamil_text?.trim().toLowerCase() === normInput) return true;
        return false;
      });
      if (cacheEntry) {
        const candidate =
          toLang === 'en'
            ? cacheEntry.english_text
            : toLang === 'si'
            ? cacheEntry.sinhala_text
            : cacheEntry.tamil_text;
        if (candidate && respectsGlossaryTerms(candidate, glossaryHit.matchedTerms)) {
          return {
            translation: candidate,
            confidence: Number(cacheEntry.confidence) || 1.0,
            requiresReview: false,
            reason: cacheEntry.low_confidence_reason || 'Verified HITL Cache Match',
            source: 'LOCAL_MEMORY',
            version: 1,
            matchedTerms: glossaryHit.matchedTerms,
            detectedFrom: fromLang,
          };
        }
      }
    }

    const memoryMatch = TranslationMemory.lookup(trimmed, fromLang, toLang, db);
    if (
      memoryMatch &&
      respectsGlossaryTerms(memoryMatch.translated_text, glossaryHit.matchedTerms)
    ) {
      return {
        translation: memoryMatch.translated_text,
        confidence: memoryMatch.confidence,
        requiresReview: false,
        reason: '',
        source: 'LOCAL_MEMORY',
        version: memoryMatch.version,
        matchedTerms: glossaryHit.matchedTerms,
        detectedFrom: fromLang,
      };
    }

    // ==========================================
    // 3. Central Translation Service (CTS) Lookup
    // ==========================================
    const ctsEnabled = SystemConfig.getBoolean(db, 'CTS_ENABLED', true);

    if (ctsEnabled) {
      try {
        const ctsResult = await TranslationApi.lookupTranslation(trimmed, fromLang, toLang, db);
        if (
          ctsResult &&
          ctsResult.found &&
          ctsResult.translatedText &&
          respectsGlossaryTerms(ctsResult.translatedText, glossaryHit.matchedTerms)
        ) {
          TranslationMemory.save(
            trimmed,
            ctsResult.translatedText,
            fromLang,
            toLang,
            'CENTRAL_REPOSITORY',
            db,
            ctsResult.version || 1,
            ctsResult.confidence || 0.98
          );
          saveDbCallback();

          return {
            translation: ctsResult.translatedText,
            confidence: ctsResult.confidence || 0.98,
            requiresReview: false,
            reason: '',
            source: 'CENTRAL_REPOSITORY',
            version: ctsResult.version || 1,
            matchedTerms: glossaryHit.matchedTerms,
            detectedFrom: fromLang,
          };
        }
      } catch (err) {
        console.warn('[CTS Pipeline] CTS query failed or timed out. Falling back to Gemini...', err);
      }
    }

    // ==========================================
    // 4. Gemini AI & Protected Google HTTP Fallback
    // ==========================================
    const fallbackResult =
      fromLang === 'en'
        ? await translateEnglishToTarget(trimmed, toLang, db)
        : await translateSinhalaToTarget(
            trimmed,
            toLang,
            isNameField,
            customContext,
            db
          );

    const sourceHeader: TranslationSource =
      fallbackResult.tier === 'glossary' || fallbackResult.tier === 'glossary_tokens'
        ? 'LOCAL_GLOSSARY'
        : fallbackResult.tier === 'cache'
        ? 'LOCAL_MEMORY'
        : fallbackResult.tier === 'gemini'
        ? 'AI_GEMINI'
        : 'FALLBACK';

    if (fallbackResult.translation) {
      TranslationMemory.save(
        trimmed,
        fallbackResult.translation,
        fromLang,
        toLang,
        sourceHeader,
        db,
        1,
        fallbackResult.confidence
      );

      if (ctsEnabled && sourceHeader !== 'LOCAL_GLOSSARY') {
        TranslationQueue.queueSubmission(
          trimmed,
          fallbackResult.translation,
          fromLang,
          toLang,
          sourceHeader,
          fallbackResult.confidence,
          db
        );
      }

      saveDbCallback();
    }

    return {
      translation: fallbackResult.translation,
      confidence: fallbackResult.confidence,
      requiresReview: fallbackResult.requiresReview,
      reason: fallbackResult.reason,
      source: sourceHeader,
      version: 1,
      matchedTerms: fallbackResult.matchedTerms || glossaryHit.matchedTerms,
      detectedFrom: fromLang,
    };
  }
}

