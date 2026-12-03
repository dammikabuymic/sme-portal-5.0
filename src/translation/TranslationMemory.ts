import { TranslationMemoryItem, TranslationSource } from './TranslationTypes';
import { generateSystemId } from '../utils/idGenerator';

export class TranslationMemory {
  /**
   * Normalize text as per section 18:
   * - Remove leading/trailing spaces
   * - Remove duplicate internal spaces
   * - Lowercase for comparison
   */
  public static normalizeText(text: string): string {
    if (!text) return '';
    return text
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  /**
   * Search local translation memory
   */
  public static lookup(
    sourceText: string,
    fromLang: string,
    toLang: string,
    db: any
  ): TranslationMemoryItem | null {
    if (!db.translationMemory) {
      db.translationMemory = [];
    }

    const items: TranslationMemoryItem[] = db.translationMemory;
    const targetTextNorm = this.normalizeText(sourceText);

    if (!targetTextNorm) return null;

    // First try exact match
    let match = items.find(
      (item) =>
        item.language_from.toLowerCase() === fromLang.toLowerCase() &&
        item.language_to.toLowerCase() === toLang.toLowerCase() &&
        item.source_text === sourceText
    );

    if (match) {
      return match;
    }

    // Fallback: try normalized comparison (Section 18)
    match = items.find(
      (item) =>
        item.language_from.toLowerCase() === fromLang.toLowerCase() &&
        item.language_to.toLowerCase() === toLang.toLowerCase() &&
        this.normalizeText(item.source_text) === targetTextNorm
    );

    return match || null;
  }

  /**
   * Save a translation item to translation memory
   */
  public static save(
    sourceText: string,
    translatedText: string,
    fromLang: string,
    toLang: string,
    source: TranslationSource,
    db: any,
    version: number = 1,
    confidence: number = 0.95
  ): TranslationMemoryItem {
    if (!db.translationMemory) {
      db.translationMemory = [];
    }

    const items: TranslationMemoryItem[] = db.translationMemory;
    
    // Check if we already have it
    const existingIdx = items.findIndex(
      (item) =>
        item.language_from.toLowerCase() === fromLang.toLowerCase() &&
        item.language_to.toLowerCase() === toLang.toLowerCase() &&
        this.normalizeText(item.source_text) === this.normalizeText(sourceText)
    );

    const now = new Date().toISOString();

    if (existingIdx >= 0) {
      const existing = items[existingIdx];
      // Compare versions (Section 17: Replace if Newer, Ignore if Older)
      if (version >= existing.version) {
        items[existingIdx] = {
          ...existing,
          translated_text: translatedText,
          translation_source: source,
          version,
          confidence,
          updated_at: now,
        };
      }
      return items[existingIdx];
    } else {
      const newItem: TranslationMemoryItem = {
        id: generateSystemId('TM'),
        language_from: fromLang,
        language_to: toLang,
        source_text: sourceText,
        translated_text: translatedText,
        translation_source: source,
        version,
        confidence,
        last_sync: null,
        created_at: now,
        updated_at: now,
      };
      items.push(newItem);
      return newItem;
    }
  }
}
