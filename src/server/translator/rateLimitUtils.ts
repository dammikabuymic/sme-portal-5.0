import { GoogleGenAI } from "@google/genai";

export function isRateLimitErrorText(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();
  return lower.includes('rate exceeded') ||
         lower.includes('rate limit') ||
         lower.includes('quota exceeded') ||
         lower.includes('too many requests') ||
         lower.includes('resource_exhausted') ||
         lower.includes('429');
}

let aiClient: GoogleGenAI | null = null;
let lastApiKey: string | null = null;

export const getGeminiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient || lastApiKey !== apiKey) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build-translation-engine',
        }
      }
    });
    lastApiKey = apiKey;
  }
  return aiClient;
};
