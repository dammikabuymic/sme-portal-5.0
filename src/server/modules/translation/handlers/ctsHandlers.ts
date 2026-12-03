import { adaptHandler, readDatabase, writeDatabase } from '../../../kernel';
import { TranslationService } from '../../../../translation/TranslationService';
import { TranslationMemory } from '../../../../translation/TranslationMemory';
import { generateCtsId, generateSystemId, ID_PREFIX } from '../../../../utils/idGenerator';

export const handleTranslate = adaptHandler(async (req, res) => {
  try {
    const { text, targetLang, isNameField, customContext } = req.body || {};
    if (!text) return res.status(400).json({ error: 'No text provided' });

    const dbState = readDatabase();
    const result = await TranslationService.translate(
      text,
      targetLang || 'en',
      !!isNameField,
      customContext || '',
      dbState,
      () => writeDatabase(dbState)
    );

    return res.json({
      translation: result.translation,
      confidence: result.confidence,
      requiresReview: result.requiresReview,
      reason: result.reason,
      tier:
        result.source === 'LOCAL_GLOSSARY'
          ? 'glossary'
          : result.source === 'LOCAL_MEMORY'
          ? 'cache'
          : result.source === 'CENTRAL_REPOSITORY'
          ? 'cts'
          : result.source === 'AI_GEMINI'
          ? 'gemini'
          : 'fallback',
      source: result.source,
      version: result.version,
      matchedTerms: result.matchedTerms || [],
      detectedFrom: result.detectedFrom
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Translation failed', details: err.message });
  }
});

export const handleHealth = adaptHandler((_req, res) => {
  return res.json({ status: 'ok', service: 'Central Translation Service', version: 'v1.0.0' });
});

export const handleDirectTranslate = adaptHandler(async (req, res) => {
  try {
    const { text, to, isNameField, customContext } = req.body || {};
    if (!text) return res.status(400).json({ error: 'Text is required' });
    const targetLang = (to || 'si') as 'en' | 'si' | 'ta';

    const db = readDatabase();
    const result = await TranslationService.translate(
      text,
      targetLang,
      !!isNameField,
      customContext || '',
      db,
      () => writeDatabase(db)
    );

    return res.json({
      translatedText: result.translation,
      confidence: result.confidence,
      requiresReview: result.requiresReview,
      reason: result.reason,
      tier:
        result.source === 'LOCAL_GLOSSARY'
          ? 'glossary'
          : result.source === 'LOCAL_MEMORY'
          ? 'cache'
          : result.source === 'CENTRAL_REPOSITORY'
          ? 'cts'
          : result.source === 'AI_GEMINI'
          ? 'gemini'
          : 'fallback',
      source: result.source,
      matchedTerms: result.matchedTerms || []
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Translation error' });
  }
});

export const handleLookup = adaptHandler((req, res) => {
  try {
    const { text, from, to } = req.body || {};
    if (!text) return res.status(400).json({ error: 'Text is required' });

    const db = readDatabase();
    if (!db.ctsRepository) db.ctsRepository = [];

    const normalizedSearch = TranslationMemory.normalizeText(text);
    const found = db.ctsRepository.find(
      (item: any) =>
        item.language_from.toLowerCase() === from.toLowerCase() &&
        item.language_to.toLowerCase() === to.toLowerCase() &&
        TranslationMemory.normalizeText(item.source_text) === normalizedSearch
    );

    if (found) {
      return res.json({
        found: true,
        translatedText: found.translated_text,
        confidence: found.confidence || 0.99,
        version: found.version || 1
      });
    }

    return res.json({ found: false });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error' });
  }
});

export const handleSubmit = adaptHandler(async (req, res) => {
  try {
    const { text, translatedText, from, to, source, confidence } = req.body || {};
    if (!text || !translatedText) {
      return res.status(400).json({ error: 'Source text and translated text are required' });
    }

    const db = readDatabase();
    if (!db.ctsSubmissions) db.ctsSubmissions = [];
    if (!db.ctsRepository) db.ctsRepository = [];

    const submission = {
      id: generateSystemId(ID_PREFIX.SUBSCRIBER),
      source_text: text,
      translated_text: translatedText,
      language_from: from,
      language_to: to,
      source,
      confidence,
      status: 'Pending Review',
      created_at: new Date().toISOString()
    };
    db.ctsSubmissions.push(submission);

    const normalizedSearch = TranslationMemory.normalizeText(text);
    const existingIdx = db.ctsRepository.findIndex(
      (item: any) =>
        item.language_from.toLowerCase() === from.toLowerCase() &&
        item.language_to.toLowerCase() === to.toLowerCase() &&
        TranslationMemory.normalizeText(item.source_text) === normalizedSearch
    );

    const nextVersion = existingIdx >= 0 ? (db.ctsRepository[existingIdx].version || 1) + 1 : 1;
    const repoItem = {
      id: existingIdx >= 0 ? db.ctsRepository[existingIdx].id : generateCtsId(),
      source_text: text,
      translated_text: translatedText,
      language_from: from,
      language_to: to,
      version: nextVersion,
      confidence: confidence || 0.95,
      approved: true,
      updated_at: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      db.ctsRepository[existingIdx] = repoItem;
    } else {
      db.ctsRepository.push(repoItem);
    }

    await writeDatabase(db);
    return res.json({ success: true, submissionId: submission.id });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error' });
  }
});

export const handleSync = adaptHandler((req, res) => {
  try {
    const localVersion = Number(req.query.version || 0);
    const db = readDatabase();
    if (!db.ctsRepository) db.ctsRepository = [];

    const updates = db.ctsRepository.filter((item: any) => item.version > localVersion);
    const maxVersion = updates.reduce((max: number, item: any) => Math.max(max, item.version || 1), localVersion);

    return res.json({
      translations: updates,
      currentVersion: maxVersion
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error' });
  }
});
