import { StoreDatabase, TranslationCacheItem } from "../../types";
import { isRateLimitErrorText, getGeminiClient } from "./rateLimitUtils";
import { lookupGlossaryFirst, protectGlossaryTermsForFallback } from "./glossaryLookup";

/**
 * 4-Tier Translation Engine: English to Target Language (Sinhala or Tamil)
 */
export async function translateEnglishToTarget(
  text: string,
  targetLang: "si" | "ta" | "en",
  db: StoreDatabase
): Promise<{ translation: string; confidence: number; requiresReview: boolean; reason: string; tier: string; matchedTerms?: Array<{ source: string; target: string }> }> {
  if (!text || !text.trim()) {
    return { translation: "", confidence: 1.0, requiresReview: false, reason: "", tier: "empty" };
  }
  
  if (targetLang === "en") {
    return { translation: text, confidence: 1.0, requiresReview: false, reason: "", tier: "noop" };
  }

  const trimmed = text.trim();
  const engineMode = db.config?.translationEngine || "static";

  if (!db.translationGlossary) db.translationGlossary = [];
  if (!db.translationCache) db.translationCache = [];

  // 1. GLOSSARY-FIRST PRIORITY LOOKUP (checked before Cache, Gemini, Google Translate)
  let glossaryMatchedTerms: Array<{ source: string; target: string }> = [];
  try {
    const glossaryResult = lookupGlossaryFirst(trimmed, "en", targetLang, db);
    glossaryMatchedTerms = glossaryResult.matchedTerms;
    if (glossaryResult.exact && glossaryResult.translation) {
      console.log(`[Eng Glossary Match] "${trimmed}" -> "${glossaryResult.translation}"`);
      return {
        translation: glossaryResult.translation,
        confidence: 1.0,
        requiresReview: false,
        reason: "",
        tier: glossaryResult.tier,
        matchedTerms: glossaryResult.matchedTerms
      };
    }
  } catch (err: any) {
    console.error("[Eng Glossary Error]:", err.message);
  }

  // 2. TRANSLATION CACHE LOOKUP
  try {
    const cachedItem = db.translationCache.find(
      (item) => item.english_text.toLowerCase() === trimmed.toLowerCase()
    );

    if (cachedItem) {
      const result = targetLang === "si" ? cachedItem.sinhala_text : cachedItem.tamil_text;
      if (result) {
        // Ensure cached value still respects any newly added glossary term overrides
        const hasGlossaryConflict = glossaryMatchedTerms.some(
          (m) => !result.toLowerCase().includes(m.target.toLowerCase())
        );
        if (!hasGlossaryConflict) {
          console.log(`[Eng Cache Hit] "${trimmed}" -> "${result}"`);
          return {
            translation: result,
            confidence: cachedItem.confidence ?? 0.95,
            requiresReview: !!cachedItem.requires_review,
            reason: cachedItem.low_confidence_reason ?? "",
            tier: "cache",
            matchedTerms: glossaryMatchedTerms
          };
        }
      }
    }
  } catch (err: any) {
    console.error("[Eng Cache Error]:", err.message);
  }

  // 3. AI GEMINI TRANSLATION
  let translatedText = "";
  let confidence = 0.95;
  let requiresReview = false;
  let reviewReason = "";
  let tierName = "gemini";

  const glossaryConstraintPrompt = glossaryMatchedTerms.length > 0
    ? `\nMandatory Admin Glossary Rules (YOU MUST use these exact target translations for these terms): ${glossaryMatchedTerms.map((m) => `"${m.source}" -> "${m.target}"`).join("; ")}.`
    : "";

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && engineMode !== "static") {
    try {
      console.log(`[Eng Gemini] Translating to ${targetLang}: "${trimmed.substring(0, 30)}..."`);
      const client = getGeminiClient();

      if (client) {
        const targetLangName = targetLang === 'si' ? 'Sinhala (සිංහල)' : 'Tamil (தமிழ்)';
        const instructions = `Translate this agribusiness eCommerce storefront content from English into high-quality, professional, natural-sounding ${targetLangName}. Return ONLY the direct clean translated text, with absolutely zero conversational introductory words or explanations or markdown tags.${glossaryConstraintPrompt} Input text: "${trimmed}"`;

        const modelResponse = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: instructions,
          config: {
            systemInstruction: `You are an expert agricultural and eCommerce translation localization engine. You output direct clean translations to ${targetLangName} without chat intros, explanations, or formatting asterisks.${glossaryConstraintPrompt}`,
            temperature: 0.1,
          }
        });

        const candidate = modelResponse.text;
        if (candidate && candidate.trim()) {
          const cleaned = candidate.trim()
            .replace(/\*\*/g, "")
            .replace(/^["'>\s]+|["'<\s]+$/g, "")
            .trim();
          if (isRateLimitErrorText(cleaned)) {
            translatedText = "";
          } else {
            translatedText = cleaned;
            console.log(`[Eng Gemini Success] "${translatedText}"`);
          }
        }
      }
    } catch (err: any) {
      console.error("[Eng Gemini Failed]:", err.message || err);
      requiresReview = true;
      reviewReason = `Gemini run error: ${err.message || err}`;
    }
  }

  // 4. HTTP FALLBACK (with Admin Glossary Term Protection)
  if (!translatedText || translatedText === trimmed || isRateLimitErrorText(translatedText)) {
    try {
      console.warn(`[Eng Tier 4 Fallback] Google HTTP Fallback for: "${trimmed.substring(0, 20)}..."`);
      const targetCode = targetLang;
      const { protectedText, restore } = protectGlossaryTermsForFallback(trimmed, glossaryMatchedTerms);
      const payloadUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetCode}&dt=t&q=${encodeURIComponent(protectedText)}`;
      
      const response = await fetch(payloadUrl);
      if (!response.ok) {
        throw new Error(`HTTP fallback status: ${response.status}`);
      }
      const arrayData = await response.json();
      
      if (arrayData && arrayData[0]) {
        const rawCandidate = arrayData[0].map((chunk: any) => chunk[0]).join("").trim();
        const fallbackCandidate = restore(rawCandidate);
        if (!isRateLimitErrorText(fallbackCandidate)) {
          translatedText = fallbackCandidate;
          console.log(`[Eng Tier 4 Recovery] "${translatedText}"`);
          confidence = glossaryMatchedTerms.length > 0 ? 0.72 : 0.50;
          requiresReview = true;
          reviewReason = glossaryMatchedTerms.length > 0
            ? "Google Translate fallback with Admin Glossary overrides applied"
            : "Direct Google Translate fallback";
          tierName = "fallback_api";
        } else {
          translatedText = trimmed;
        }
      }
    } catch (fallbackErr: any) {
      console.error("[Eng Tier 4 Failure] Fallback translation failed:", fallbackErr.message);
      translatedText = trimmed;
      confidence = 0.10;
      requiresReview = true;
      reviewReason = "Complete localized translation channel disconnect.";
      tierName = "input_fallback";
    }
  }

  if (isRateLimitErrorText(translatedText)) {
    translatedText = trimmed;
  }

  // WRITE BACK TO CACHE
  if (translatedText && translatedText !== trimmed && !isRateLimitErrorText(translatedText)) {
    try {
      const existingIdx = db.translationCache.findIndex(
        (item) => item.english_text.toLowerCase() === trimmed.toLowerCase()
      );

      const cacheItem: TranslationCacheItem = {
        sinhala_text: targetLang === "si" ? translatedText : (db.translationCache[existingIdx]?.sinhala_text || ""),
        english_text: trimmed,
        tamil_text: targetLang === "ta" ? translatedText : (db.translationCache[existingIdx]?.tamil_text || ""),
        context: "CMS Page Content Management",
        confidence,
        requires_review: requiresReview,
        low_confidence_reason: reviewReason,
        created_at: new Date().toISOString()
      };

      if (existingIdx >= 0) {
        db.translationCache[existingIdx] = {
          ...db.translationCache[existingIdx],
          ...cacheItem,
          sinhala_text: targetLang === "si" ? translatedText : (db.translationCache[existingIdx].sinhala_text || ""),
          tamil_text: targetLang === "ta" ? translatedText : (db.translationCache[existingIdx].tamil_text || "")
        };
      } else {
        db.translationCache.push(cacheItem);
      }
    } catch (saveErr: any) {
      console.error("[Eng Cache write failure]:", saveErr.message);
    }
  }

  return {
    translation: translatedText,
    confidence,
    requiresReview,
    reason: reviewReason,
    tier: tierName,
    matchedTerms: glossaryMatchedTerms
  };
}
