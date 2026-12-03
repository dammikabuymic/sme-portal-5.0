import { StoreDatabase, TranslationCacheItem } from "../../types";
import { isRateLimitErrorText, getGeminiClient } from "./rateLimitUtils";
import { lookupGlossaryFirst, protectGlossaryTermsForFallback } from "./glossaryLookup";

/**
 * 4-Tier Translation Engine: Sinhala to Target Language
 */
export async function translateSinhalaToTarget(
  text: string,
  targetLang: "en" | "ta" | "si",
  isNameField: boolean = false,
  customContext: string = "",
  db: StoreDatabase
): Promise<{ translation: string; confidence: number; requiresReview: boolean; reason: string; tier: string; matchedTerms?: Array<{ source: string; target: string }> }> {
  if (!text || !text.trim()) {
    return { translation: "", confidence: 1.0, requiresReview: false, reason: "", tier: "empty" };
  }
  
  if (targetLang === "si") {
    return { translation: text, confidence: 1.0, requiresReview: false, reason: "", tier: "noop" };
  }

  const trimmed = text.trim();
  const derivedContext = customContext 
    ? customContext 
    : isNameField 
    ? "eCommerce Botanical Item Name" 
    : "eCommerce Catalog Detailed Description";

  const engineMode = db.config?.translationEngine || "static";

  if (!db.translationGlossary) db.translationGlossary = [];
  if (!db.translationCache) db.translationCache = [];

  // TIER 1: MANUAL GLOSSARY DICTIONARY LOOKUP (checked before Cache, Gemini, Google Translate)
  let glossaryMatchedTerms: Array<{ source: string; target: string }> = [];
  try {
    const glossaryResult = lookupGlossaryFirst(trimmed, "si", targetLang, db);
    glossaryMatchedTerms = glossaryResult.matchedTerms;
    if (glossaryResult.exact && glossaryResult.translation) {
      console.log(`[Tier 1: Glossary Match] "${trimmed}" -> "${glossaryResult.translation}"`);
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
    console.error("[Tier 1: Glossary Error]:", err.message);
  }

  // TIER 2: PERSISTENT CACHE CHECKING
  try {
    const cachedItem = db.translationCache.find(
      (item) => item.sinhala_text.toLowerCase() === trimmed.toLowerCase()
    );

    if (cachedItem) {
      const result = targetLang === "en" ? cachedItem.english_text : cachedItem.tamil_text;
      if (result) {
        const hasGlossaryConflict = glossaryMatchedTerms.some(
          (m) => !result.toLowerCase().includes(m.target.toLowerCase())
        );
        if (!hasGlossaryConflict) {
          console.log(`[Tier 2: Cache Hit] Found cached pair for "${trimmed}" -> "${result}"`);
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
    console.error("[Tier 2: Cache Error]:", err.message);
  }

  if (engineMode === "static") {
    const localDict: any = {
      'Organic Spices': { si: 'කාබනික කුළුබඩු', ta: 'கரிம மசாலாப் பொருட்கள்', en: 'Organic Spices' },
      'Ceylon Tea': { si: 'ලංකා තේ', ta: 'சிலோன் தேநீர்', en: 'Ceylon Tea' },
      'Coconut Products': { si: 'පොල් ආශ්‍රිත නිෂ්පාදන', ta: 'தேங்காய் பொருட்கள்', en: 'Coconut Products' },
      'Wellness & Herbal': { si: 'සුවතාවය සහ ඖෂධීය', ta: 'ஆரோக்கியம் மற்றும் மூலிகை', en: 'Wellness & Herbal' },
      'Premium Ceylon Cinnamon Quills (Alba)': { si: 'ඇල්බා කුරුඳු පොතු', ta: 'பிரீமியம் சிலோன் இலவங்கப்பட்டை', en: 'Premium Ceylon Cinnamon Quills (Alba)' },
      'Organic Single Estate OP Ceylon Black Tea': { si: 'කාබනික කළු තේ (OP)', ta: 'கரிம சிலோன் கருப்பு தேநீர்', en: 'Organic Single Estate OP Ceylon Black Tea' },
      'Cold-Pressed Organic Virgin Coconut Oil': { si: 'සිසිල් කළ මාධ්‍යයෙන් පෙරාගත් කාබනික පොල්තෙල්', ta: 'குளிர் அழுத்தப்பட்ட கரிம கன்னி தேங்காய் எண்ணெய்', en: 'Cold-Pressed Organic Virgin Coconut Oil' },
      'Organic Pure Moringa Powder Superfood': { si: 'කාබනික මුරුංගා කුඩු', ta: 'கரிம தூய முருங்கை தூள்', en: 'Organic Pure Moringa Powder Superfood' },
      'Organic Whole Black Pepper (High Piperine)': { si: 'කාබනික ගම්මිරිස් ඇට', ta: 'கரிம முழு கருப்பு மிளகு', en: 'Organic Whole Black Pepper (High Piperine)' },
      'Premium Silver Tips Imperial White Tea': { si: 'සිල්වර් ටිප්ස් සුදු තේ', ta: 'பிரீமியம் சில்வர் டிப்ஸ் வெள்ளை தேநீர்', en: 'Premium Silver Tips Imperial White Tea' }
    };

    let matchedText = trimmed;
    for (const [eng, dict] of Object.entries(localDict)) {
      if ((dict as any).si?.toLowerCase() === trimmed.toLowerCase()) {
        matchedText = targetLang === "en" ? eng : (dict as any).ta;
        break;
      }
    }
    return { translation: matchedText, confidence: 0.90, requiresReview: false, reason: "Static dictionary fallback match", tier: "static_dictionary", matchedTerms: glossaryMatchedTerms };
  }

  // TIER 3: AI GEMINI TRANSLATION ENGINE
  let translatedText = "";
  let confidence = 0.95;
  let requiresReview = false;
  let reviewReason = "";
  let tierName = "gemini";

  const glossaryConstraintPrompt = glossaryMatchedTerms.length > 0
    ? `\n- Mandatory Admin Glossary Rules (YOU MUST use these exact target translations): ${glossaryMatchedTerms.map((m) => `"${m.source}" -> "${m.target}"`).join("; ")}.`
    : "";

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      console.log(`[Tier 3: Gemini] Translating to ${targetLang}: "${trimmed.substring(0, 30)}..."`);
      const client = getGeminiClient();

      if (client) {
        const targetLangName = targetLang === 'en' ? 'English' : 'Tamil (தமிழ்)';
        const contextRules = `
[Active Segment Context: "${derivedContext}"]
- Always translate agriculture, plants, and groceries using local botanical nomenclature (e.g., "කරපිංචා" -> "Curry Leaves", "සියඹලා" -> "Tamarind").
- Match unit metric conversions gracefully ("කිලෝ" -> "kg", "මිටි" -> "bundles").
- If the translation description context refers to logistics shipping or transit, translate Sinhala transit commands into logistics transit equivalents ("නැව්ගත කිරීම" -> "dispatched/shipping" instead of "marine boat vessel").${glossaryConstraintPrompt}
`;

        const instructions = isNameField
          ? `Translate these Sri Lankan food, produce, or botanical species in Sinhala into their direct professional ${targetLangName} equivalents. Return only the direct translated words, with zero introductory preambles or explanations. Input: "${trimmed}"\n\n${contextRules}`
          : `Translate this Sri Lankan organic commerce catalog description in Sinhala into a polished, marketing-ready ${targetLangName} description. Return only the clean translated text, with no introductory text or markdown tags. Input: "${trimmed}"\n\n${contextRules}`;

        const generatePromise = client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: instructions,
          config: {
            systemInstruction: `You are an enterprise agribusiness localization engine. You output direct clean translations to ${targetLangName} without conversational intros, explanations, markdown containers, or asterisks.`,
            temperature: 0.1,
          }
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          const timer = setTimeout(() => {
            reject(new Error("Gemini API request timed out after 5000ms"));
          }, 5000);
          generatePromise.finally(() => clearTimeout(timer));
        });

        const modelResponse = await Promise.race([generatePromise, timeoutPromise]);

        const candidate = modelResponse.text;
        if (candidate && candidate.trim()) {
          const cleanedCandidate = candidate.trim()
            .replace(/\*\*/g, "")
            .replace(/^["'>\s]+|["'<\s]+$/g, "")
            .trim();

          if (isRateLimitErrorText(cleanedCandidate)) {
            console.warn(`[Tier 3: Rate Limit Error Detected in Gemini Candidate]: ${cleanedCandidate}`);
            translatedText = "";
          } else {
            translatedText = cleanedCandidate;
            console.log(`[Tier 3: Success] Produced translation: "${translatedText}"`);

            const triggers = ["vessel", "watercraft", "boat", "ocean vessel", "option 1:", "translate these", "% error"];
            const containsTrigger = triggers.some(t => translatedText.toLowerCase().includes(t));
            
            if (containsTrigger) {
              confidence = 0.60;
              requiresReview = true;
              reviewReason = "Detected polysemous maritime or generic keywords in commerce context.";
            }
          }
        }
      }
    } catch (err: any) {
      console.error("[Tier 3: Gemini Failed]:", err.message || err);
      requiresReview = true;
      reviewReason = `Gemini run error: ${err.message || err}`;
    }
  } else {
    requiresReview = true;
    reviewReason = "GEMINI_API_KEY environment variable is missing";
  }

  // TIER 4: HTTP TRANSLATE RESILIENCY FALLBACK (with Admin Glossary Protection)
  if (!translatedText || translatedText === trimmed || translatedText.toLowerCase().includes("translate these") || isRateLimitErrorText(translatedText)) {
    try {
      console.warn(`[Tier 4: Triggered] Operating Google HTTP Fallback channel for target: "${trimmed.substring(0, 20)}..."`);
      const targetCode = targetLang;
      const { protectedText, restore } = protectGlossaryTermsForFallback(trimmed, glossaryMatchedTerms);
      const payloadUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=si&tl=${targetCode}&dt=t&q=${encodeURIComponent(protectedText)}`;
      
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
          console.log(`[Tier 4: Safe Recovery] Restored output text: "${translatedText}"`);
          
          confidence = glossaryMatchedTerms.length > 0 ? 0.70 : 0.45;
          requiresReview = true;
          reviewReason = reviewReason ? `${reviewReason}; Google Fallback integration` : "Direct Translate API fallback";
          tierName = "fallback_api";
        } else {
          translatedText = trimmed;
        }
      }
    } catch (fallbackErr: any) {
      console.error("[Tier 4: System Failure] Fallback translation failed:", fallbackErr.message);
      
      translatedText = trimmed;
      confidence = 0.10;
      requiresReview = true;
      reviewReason = "Complete localized translation channels disconnect.";
      tierName = "input_fallback";
    }
  }

  if (isRateLimitErrorText(translatedText)) {
    translatedText = trimmed;
  }

  // FINALIZE & CACHE IN DB STATE
  if (translatedText && translatedText !== trimmed && !isRateLimitErrorText(translatedText)) {
    try {
      const existingIdx = db.translationCache.findIndex(
        (item) => item.sinhala_text.toLowerCase() === trimmed.toLowerCase()
      );

      const cacheItem: TranslationCacheItem = {
        sinhala_text: trimmed,
        english_text: targetLang === "en" ? translatedText : (db.translationCache[existingIdx]?.english_text || ""),
        tamil_text: targetLang === "ta" ? translatedText : (db.translationCache[existingIdx]?.tamil_text || ""),
        context: derivedContext,
        confidence,
        requires_review: requiresReview,
        low_confidence_reason: reviewReason,
        created_at: new Date().toISOString()
      };

      if (existingIdx >= 0) {
        db.translationCache[existingIdx] = {
          ...db.translationCache[existingIdx],
          ...cacheItem,
          english_text: targetLang === "en" ? translatedText : (db.translationCache[existingIdx].english_text || ""),
          tamil_text: targetLang === "ta" ? translatedText : (db.translationCache[existingIdx].tamil_text || "")
        };
      } else {
        db.translationCache.push(cacheItem);
      }
    } catch (saveErr: any) {
      console.error("[Cache write failure]:", saveErr.message);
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
