import { translateSinhalaToTarget, translateEnglishToTarget } from '../translator';
import { GoogleGenAI } from '@google/genai';

export async function handleTranslateRoute(req: any, res: any) {
  try {
    const { text, sourceLang = 'auto', targetLang = 'en', context = '', db } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text field is required for translation' });
    }

    const currentDb = db || { glossary: [], translationMemory: [] };
    let resultObj: any = null;

    if (sourceLang === 'si' || sourceLang === 'auto') {
      resultObj = await translateSinhalaToTarget(text, targetLang, false, context, currentDb);
    } else if (sourceLang === 'en') {
      resultObj = await translateEnglishToTarget(text, targetLang, currentDb);
    } else {
      resultObj = await translateSinhalaToTarget(text, targetLang, false, context, currentDb);
    }

    const translated = typeof resultObj === 'string' ? resultObj : (resultObj?.translation || text);

    return res.json({
      success: true,
      originalText: text,
      sourceLang,
      targetLang,
      translatedText: translated,
      tier: resultObj?.tier || 'direct'
    });
  } catch (err: any) {
    console.error('[Translation API Route] Error:', err);
    return res.status(500).json({ error: err.message || 'Translation failed' });
  }
}

export async function handleAiDescribeProductRoute(req: any, res: any) {
  try {
    const { productName, category, keyFeatures } = req.body || {};
    if (!productName) {
      return res.status(400).json({ error: 'Product name is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        success: true,
        description: {
          en: `${productName} is an authentic organic Sri Lankan product carefully harvested for freshness and quality.`,
          si: `${productName} යනු නැවුම්බව සහ ගුණය උදෙසා ප්‍රවේශමෙන් නෙලාගත් දේශීය කාබනික නිෂ්පාදනයකි.`,
          ta: `${productName} என்பது புத்துணர்ச்சி மற்றும் தரத்திற்காக கவனமாக அறுவடை செய்யப்பட்ட உண்மையான இயற்கை தயாரிப்பாகும்.`
        }
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are a professional copywriter for Ceylon Organics. Write a compelling 2-sentence description for product "${productName}" in category "${category || 'Organic'}". Return JSON format: {"en": "...", "si": "...", "ta": "..."}`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      success: true,
      description: {
        en: parsed.en || `${productName} is an authentic organic Sri Lankan product.`,
        si: parsed.si || `${productName} යනු නියම දේශීය කාබනික නිෂ්පාදනයකි.`,
        ta: parsed.ta || `${productName} என்பது உண்மையான இயற்கை தயாரிப்பாகும்.`
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'AI description generation failed' });
  }
}
