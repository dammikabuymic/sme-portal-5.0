import { adaptHandler, readDatabase, writeDatabase, isUseNeon, getNeonSql } from '../../../kernel';
import { translateEnglishToTarget, detectLanguageScript } from '../../../translator';
import { TranslationService } from '../../../../translation/TranslationService';
import { TranslationSync } from '../../../../translation/TranslationSync';
import { ConfigurationRepository } from '../../../database/repositories/configurationRepository';
import { generateGlossaryId, generateTranslationGlossaryId } from '../../../../utils/idGenerator';

async function invalidateConflictingTranslationMemory(dbState: any, terms: string[]) {
  const cleanTerms = terms.map((t) => (t || '').trim().toLowerCase()).filter(Boolean);
  if (cleanTerms.length === 0) return;

  if (Array.isArray(dbState.translationMemory)) {
    dbState.translationMemory = dbState.translationMemory.filter((tm: any) => {
      const src = String(tm?.source_text || '').toLowerCase();
      return !cleanTerms.some((term) => src === term || src.includes(term));
    });
  }

  if (isUseNeon() && getNeonSql()) {
    const neonSql = getNeonSql();
    for (const term of cleanTerms) {
      try {
        await neonSql`
          DELETE FROM translation_memory
          WHERE LOWER(source_text) = ${term} OR LOWER(source_text) LIKE ${`%${term}%`}
        `;
      } catch {}
    }
  }
}

export const handleGetGlossary = adaptHandler((_req, res) => {
  try {
    const dbState = readDatabase();
    return res.json({
      success: true,
      translationGlossary: dbState.translationGlossary || [],
      glossary: dbState.glossary || [],
      dictionary: dbState.config?.dictionary || {}
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleAddGlossary = adaptHandler(async (req, res) => {
  try {
    const body = req.body || {};
    const termSi = String(body.termSi ?? body.term_si ?? '').trim();
    const termEn = String(body.termEn ?? body.term_en ?? '').trim();
    const termTa = String(body.termTa ?? body.term_ta ?? '').trim();
    const id = body.id ? String(body.id).trim() : '';
    const originalTermSi = body.originalTermSi ? String(body.originalTermSi).trim() : '';
    const originalTermEn = body.originalTermEn ? String(body.originalTermEn).trim() : '';

    if (!termEn || (!termSi && !termTa)) {
      return res.status(400).json({
        success: false,
        error: 'English term and at least one localized equivalent (Sinhala or Tamil) are required.'
      });
    }

    const dbState = readDatabase();
    if (!Array.isArray(dbState.translationGlossary)) {
      dbState.translationGlossary = [];
    }

    const existingIdx = dbState.translationGlossary.findIndex((item: any) => {
      if (id && item.id && item.id === id) return true;
      if (originalTermSi && item.term_si?.toLowerCase() === originalTermSi.toLowerCase()) return true;
      if (originalTermEn && item.term_en?.toLowerCase() === originalTermEn.toLowerCase()) return true;
      if (termSi && item.term_si?.toLowerCase() === termSi.toLowerCase()) return true;
      if (item.term_en?.toLowerCase() === termEn.toLowerCase()) return true;
      return false;
    });

    const existingItem = existingIdx >= 0 ? dbState.translationGlossary[existingIdx] : null;
    const savedItem = {
      id: existingItem?.id || id || generateTranslationGlossaryId(termEn),
      term_si: termSi,
      term_en: termEn,
      term_ta: termTa || undefined
    };

    if (existingIdx >= 0) {
      dbState.translationGlossary[existingIdx] = savedItem;
    } else {
      dbState.translationGlossary.push(savedItem);
    }

    await invalidateConflictingTranslationMemory(dbState, [termEn, termSi, termTa, originalTermEn, originalTermSi]);
    await writeDatabase(dbState);

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      try {
        if (originalTermSi && originalTermSi.toLowerCase() !== termSi.toLowerCase()) {
          await neonSql`DELETE FROM translation_glossary WHERE LOWER(term_si) = ${originalTermSi.toLowerCase()}`;
        }
        if (termSi) {
          await neonSql`
            INSERT INTO translation_glossary (id, term_si, term_en, term_ta)
            VALUES (${savedItem.id}, ${savedItem.term_si}, ${savedItem.term_en}, ${savedItem.term_ta || null})
            ON CONFLICT (term_si) DO UPDATE SET
              id = COALESCE(translation_glossary.id, EXCLUDED.id),
              term_en = EXCLUDED.term_en,
              term_ta = EXCLUDED.term_ta
          `;
        }
      } catch (sqlErr: any) {
        console.warn('[Glossary] Neon sync warning for translation_glossary:', sqlErr?.message);
      }
    }

    return res.json({
      success: true,
      glossary: savedItem,
      translationGlossary: dbState.translationGlossary
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleDeleteGlossary = adaptHandler(async (req, res) => {
  try {
    const body = req.body || {};
    const id = body.id ? String(body.id).trim() : '';
    const termSi = String(body.termSi ?? body.term_si ?? '').trim();
    const termEn = String(body.termEn ?? body.term_en ?? '').trim();

    if (!id && !termSi && !termEn) {
      return res.status(400).json({ success: false, error: 'Missing identifier for glossary deletion.' });
    }

    const dbState = readDatabase();
    if (!Array.isArray(dbState.translationGlossary)) {
      dbState.translationGlossary = [];
    }

    const beforeLen = dbState.translationGlossary.length;
    dbState.translationGlossary = dbState.translationGlossary.filter((item: any) => {
      if (id && item.id === id) return false;
      if (termSi && item.term_si?.toLowerCase() === termSi.toLowerCase()) return false;
      if (!termSi && !id && termEn && item.term_en?.toLowerCase() === termEn.toLowerCase()) return false;
      return true;
    });

    if (dbState.translationGlossary.length !== beforeLen) {
      await writeDatabase(dbState);
    }

    if (isUseNeon() && getNeonSql()) {
      const neonSql = getNeonSql();
      try {
        if (id) {
          await neonSql`DELETE FROM translation_glossary WHERE id = ${id}`;
        }
        if (termSi) {
          await neonSql`DELETE FROM translation_glossary WHERE LOWER(term_si) = ${termSi.toLowerCase()}`;
        }
      } catch {}
    }

    return res.json({
      success: true,
      translationGlossary: dbState.translationGlossary
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleUpsertIndustryGlossary = adaptHandler(async (req, res) => {
  try {
    const body = req.body || {};
    const action = body.action === 'delete' ? 'delete' : 'upsert';
    const dbState = readDatabase();
    if (!Array.isArray(dbState.glossary)) {
      dbState.glossary = [];
    }

    if (action === 'delete') {
      const id = String(body.id || '').trim();
      if (!id) {
        return res.status(400).json({ success: false, error: 'Glossary item ID is required for deletion.' });
      }
      dbState.glossary = dbState.glossary.filter((g: any) => g.id !== id);
      await writeDatabase(dbState);

      if (isUseNeon() && getNeonSql()) {
        try {
          await getNeonSql()`DELETE FROM glossary WHERE id = ${id}`;
        } catch {}
      }

      return res.json({ success: true, glossary: dbState.glossary });
    }

    const termEn = String(body.termEn || body.term?.en || (typeof body.term === 'string' ? body.term : '')).trim();
    const termSi = String(body.termSi || body.term?.si || '').trim();
    const termTa = String(body.termTa || body.term?.ta || '').trim();
    const defEn = String(body.definitionEn || body.definition?.en || (typeof body.definition === 'string' ? body.definition : '')).trim();
    const defSi = String(body.definitionSi || body.definition?.si || '').trim();
    const defTa = String(body.definitionTa || body.definition?.ta || '').trim();
    const category = String(body.category || 'Terminology').trim();
    const scientificName = String(body.scientificName || '').trim();

    if (!termEn) {
      return res.status(400).json({ success: false, error: 'English term title is required.' });
    }

    const id = String(body.id || '').trim() || generateGlossaryId(termEn);
    const existingIdx = dbState.glossary.findIndex((g: any) => g.id === id);
    const existing = existingIdx >= 0 ? dbState.glossary[existingIdx] : null;

    const record: any = {
      ...(existing || {}),
      id,
      term: termSi || termTa ? { en: termEn, si: termSi, ta: termTa } : termEn,
      term_si: termSi || undefined,
      term_ta: termTa || undefined,
      scientificName: scientificName || undefined,
      category,
      definition: {
        en: defEn || termEn,
        si: defSi || '',
        ta: defTa || ''
      }
    };

    if (existingIdx >= 0) {
      dbState.glossary[existingIdx] = record;
    } else {
      dbState.glossary.push(record);
    }

    if (body.syncToPriorityGlossary && (termSi || termTa)) {
      if (!Array.isArray(dbState.translationGlossary)) dbState.translationGlossary = [];
      const tgIdx = dbState.translationGlossary.findIndex(
        (tg: any) => tg.term_en?.toLowerCase() === termEn.toLowerCase()
      );
      const tgItem = {
        id: tgIdx >= 0 ? (dbState.translationGlossary[tgIdx].id || generateTranslationGlossaryId(termEn)) : generateTranslationGlossaryId(termEn),
        term_en: termEn,
        term_si: termSi,
        term_ta: termTa || undefined
      };
      if (tgIdx >= 0) {
        dbState.translationGlossary[tgIdx] = tgItem;
      } else {
        dbState.translationGlossary.push(tgItem);
      }
      if (isUseNeon() && getNeonSql() && termSi) {
        try {
          await getNeonSql()`
            INSERT INTO translation_glossary (id, term_si, term_en, term_ta)
            VALUES (${tgItem.id}, ${tgItem.term_si}, ${tgItem.term_en}, ${tgItem.term_ta || null})
            ON CONFLICT (term_si) DO UPDATE SET
              term_en = EXCLUDED.term_en,
              term_ta = EXCLUDED.term_ta
          `;
        } catch {}
      }
    }

    await invalidateConflictingTranslationMemory(dbState, [termEn, termSi, termTa]);
    await writeDatabase(dbState);

    if (isUseNeon() && getNeonSql()) {
      try {
        await getNeonSql()`
          INSERT INTO glossary (id, term, definition, category)
          VALUES (${id}, ${termEn.slice(0, 250)}, ${JSON.stringify(record.definition)}, ${category})
          ON CONFLICT (id) DO UPDATE SET
            term = EXCLUDED.term,
            definition = EXCLUDED.definition,
            category = EXCLUDED.category
        `;
      } catch {}
    }

    return res.json({
      success: true,
      item: record,
      glossary: dbState.glossary,
      translationGlossary: dbState.translationGlossary || []
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleUpsertDictionary = adaptHandler(async (req, res) => {
  try {
    const body = req.body || {};
    const action = body.action === 'delete' ? 'delete' : 'upsert';
    const key = String(body.key || '').trim();
    const originalKey = String(body.originalKey || '').trim();

    if (!key) {
      return res.status(400).json({ success: false, error: 'Dictionary key is required.' });
    }

    const dbState = readDatabase();
    if (!dbState.config) dbState.config = {};
    if (!dbState.config.dictionary || typeof dbState.config.dictionary !== 'object') {
      dbState.config.dictionary = {};
    }

    if (action === 'delete') {
      delete dbState.config.dictionary[key];
      await writeDatabase(dbState);
      try {
        await ConfigurationRepository.updateConfig({ dictionary: dbState.config.dictionary });
      } catch {}
      return res.json({ success: true, dictionary: dbState.config.dictionary });
    }

    const en = String(body.en ?? '').trim();
    const si = String(body.si ?? '').trim();
    const ta = String(body.ta ?? '').trim();
    if (!en) {
      return res.status(400).json({ success: false, error: 'English translation is required.' });
    }

    if (originalKey && originalKey !== key) {
      delete dbState.config.dictionary[originalKey];
    }
    dbState.config.dictionary[key] = { en, si, ta };

    await invalidateConflictingTranslationMemory(dbState, [en, si, ta]);
    await writeDatabase(dbState);
    try {
      await ConfigurationRepository.updateConfig({ dictionary: dbState.config.dictionary });
    } catch {}

    return res.json({
      success: true,
      dictionary: dbState.config.dictionary
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleSyncNow = adaptHandler(async (_req, res) => {
  try {
    const db = readDatabase();
    const success = await TranslationSync.manualSync(db, () => writeDatabase(db));
    return res.json({
      success,
      lastSync: db.translationSyncState?.lastSync || null,
      version: db.translationSyncState?.version || 0
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export const handleGetCache = adaptHandler((_req, res) => {
  try {
    const dbState = readDatabase();
    const cache = dbState.translationCache || [];
    return res.json({ success: true, cache });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleUpdateCache = adaptHandler(async (req, res) => {
  try {
    const { sinhalaText, englishText, tamilText, context } = req.body || {};
    if (!sinhalaText || (!englishText && !tamilText)) {
      return res.status(400).json({ success: false, error: "Requires original Sinhala locator plus target updates." });
    }

    const dbState = readDatabase();
    if (!dbState.translationCache) {
      dbState.translationCache = [];
    }

    const trimmedSi = sinhalaText.trim();
    const cleanCtx = context || 'Manual Operator Adjust';

    const existingIdx = dbState.translationCache.findIndex(
      (item: any) => item.sinhala_text.toLowerCase() === trimmedSi.toLowerCase()
    );

    const cacheItem = {
      sinhala_text: trimmedSi,
      english_text: englishText ? englishText.trim() : (existingIdx >= 0 ? dbState.translationCache[existingIdx].english_text : ""),
      tamil_text: tamilText ? tamilText.trim() : (existingIdx >= 0 ? dbState.translationCache[existingIdx].tamil_text : ""),
      context: cleanCtx,
      confidence: 1.0,
      requires_review: false,
      low_confidence_reason: 'Administrative Direct Manual Approved Match',
      created_at: new Date().toISOString()
    };

    if (existingIdx >= 0) {
      dbState.translationCache[existingIdx] = cacheItem;
    } else {
      dbState.translationCache.push(cacheItem);
    }

    let namesUpdated = 0;
    let descsUpdated = 0;

    if (dbState.products) {
      dbState.products = dbState.products.map((prod: any) => {
        let updated = false;
        const nameObj = typeof prod.name === 'object' ? { ...prod.name } : { en: prod.name, si: '', ta: '' };
        const descObj = typeof prod.description === 'object' ? { ...prod.description } : { en: prod.description, si: '', ta: '' };

        if (nameObj.si && nameObj.si.trim().toLowerCase() === trimmedSi.toLowerCase()) {
          if (englishText) {
            nameObj.en = englishText.trim();
            updated = true;
            namesUpdated++;
          }
          if (tamilText) {
            nameObj.ta = tamilText.trim();
            updated = true;
            namesUpdated++;
          }
        }

        if (descObj.si && descObj.si.trim().toLowerCase() === trimmedSi.toLowerCase()) {
          if (englishText) {
            descObj.en = englishText.trim();
            updated = true;
            descsUpdated++;
          }
          if (tamilText) {
            descObj.ta = tamilText.trim();
            updated = true;
            descsUpdated++;
          }
        }

        if (updated) {
          return {
            ...prod,
            name: nameObj,
            description: descObj
          };
        }
        return prod;
      });
    }

    await writeDatabase(dbState);

    if (isUseNeon() && getNeonSql()) {
      try {
        await getNeonSql()`
          INSERT INTO translation_cache (sinhala_text, english_text, tamil_text, context, confidence, requires_review, low_confidence_reason)
          VALUES (${cacheItem.sinhala_text}, ${cacheItem.english_text}, ${cacheItem.tamil_text || null}, ${cacheItem.context}, ${cacheItem.confidence}, ${cacheItem.requires_review}, ${cacheItem.low_confidence_reason})
          ON CONFLICT (sinhala_text) DO UPDATE SET
            english_text = EXCLUDED.english_text,
            tamil_text = EXCLUDED.tamil_text,
            context = EXCLUDED.context,
            confidence = EXCLUDED.confidence,
            requires_review = EXCLUDED.requires_review,
            low_confidence_reason = EXCLUDED.low_confidence_reason
        `;
      } catch {}
    }

    return res.json({
      success: true,
      cache: dbState.translationCache,
      message: "Human modification written. SQL structures aligned and propagated across lists.",
      propagations: namesUpdated + descsUpdated
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleDeleteCache = adaptHandler(async (req, res) => {
  try {
    const { sinhalaText, englishText } = req.body || {};
    const targetSi = String(sinhalaText || '').trim().toLowerCase();
    const targetEn = String(englishText || '').trim().toLowerCase();
    if (!targetSi && !targetEn) {
      return res.status(400).json({ success: false, error: 'Missing cache key.' });
    }

    const dbState = readDatabase();
    if (!Array.isArray(dbState.translationCache)) dbState.translationCache = [];

    dbState.translationCache = dbState.translationCache.filter((item: any) => {
      if (targetSi && item.sinhala_text?.trim().toLowerCase() === targetSi) return false;
      if (!targetSi && targetEn && item.english_text?.trim().toLowerCase() === targetEn) return false;
      return true;
    });

    await writeDatabase(dbState);

    if (isUseNeon() && getNeonSql() && targetSi) {
      try {
        await getNeonSql()`DELETE FROM translation_cache WHERE LOWER(sinhala_text) = ${targetSi}`;
      } catch {}
    }

    return res.json({ success: true, cache: dbState.translationCache });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleTestTranslation = adaptHandler(async (req, res) => {
  try {
    const { text, targetLang, isNameField, customContext } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ success: false, error: 'Sample text is required.' });
    }

    const dbState = readDatabase();
    const dryDb = {
      ...dbState,
      translationMemory: Array.isArray(dbState.translationMemory) ? [...dbState.translationMemory] : [],
      ctsSubmissions: Array.isArray(dbState.ctsSubmissions) ? [...dbState.ctsSubmissions] : []
    };

    const result = await TranslationService.translate(
      String(text),
      (targetLang || 'si') as 'en' | 'si' | 'ta',
      !!isNameField,
      customContext || '',
      dryDb,
      () => {}
    );

    const tier =
      result.source === 'LOCAL_GLOSSARY'
        ? 'glossary'
        : result.source === 'LOCAL_MEMORY'
        ? 'cache'
        : result.source === 'CENTRAL_REPOSITORY'
        ? 'cts'
        : result.source === 'AI_GEMINI'
        ? 'gemini'
        : 'fallback';

    return res.json({
      success: true,
      translation: result.translation,
      source: result.source,
      tier,
      confidence: result.confidence,
      requiresReview: result.requiresReview,
      reason: result.reason,
      matchedTerms: result.matchedTerms || [],
      detectedFrom: result.detectedFrom || detectLanguageScript(String(text))
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handlePreTranslateAll = adaptHandler(async (_req, res) => {
  try {
    const dbState = readDatabase();
    let actionCounter = 0;

    if (Array.isArray(dbState.products)) {
      for (let i = 0; i < dbState.products.length; i++) {
        const prod = dbState.products[i];
        const nameObj = typeof prod.name === 'object' ? { ...prod.name } : { en: prod.name || '', si: '', ta: '' };
        const descObj = typeof prod.description === 'object' ? { ...prod.description } : { en: prod.description || '', si: '', ta: '' };
        const nameSource = nameObj.en || nameObj.si || nameObj.ta || '';
        const descSource = descObj.en || descObj.si || descObj.ta || '';

        let updated = false;

        if (!nameObj.en && nameSource) {
          const resEn = await TranslationService.translate(nameSource, 'en', true, 'eCommerce Item Name', dbState, () => {});
          if (resEn.translation) {
            nameObj.en = resEn.translation;
            updated = true;
            actionCounter++;
          }
        }
        if (!nameObj.si && nameSource) {
          const resSi = await TranslationService.translate(nameSource, 'si', true, 'eCommerce Item Name', dbState, () => {});
          if (resSi.translation) {
            nameObj.si = resSi.translation;
            updated = true;
            actionCounter++;
          }
        }
        if (!nameObj.ta && nameSource) {
          const resTa = await TranslationService.translate(nameSource, 'ta', true, 'eCommerce Item Name', dbState, () => {});
          if (resTa.translation) {
            nameObj.ta = resTa.translation;
            updated = true;
            actionCounter++;
          }
        }

        if (!descObj.en && descSource) {
          const resEn = await TranslationService.translate(descSource, 'en', false, 'eCommerce Catalog Detailed Description', dbState, () => {});
          if (resEn.translation) {
            descObj.en = resEn.translation;
            updated = true;
            actionCounter++;
          }
        }
        if (!descObj.si && descSource) {
          const resSi = await TranslationService.translate(descSource, 'si', false, 'eCommerce Catalog Detailed Description', dbState, () => {});
          if (resSi.translation) {
            descObj.si = resSi.translation;
            updated = true;
            actionCounter++;
          }
        }
        if (!descObj.ta && descSource) {
          const resTa = await TranslationService.translate(descSource, 'ta', false, 'eCommerce Catalog Detailed Description', dbState, () => {});
          if (resTa.translation) {
            descObj.ta = resTa.translation;
            updated = true;
            actionCounter++;
          }
        }

        if (updated) {
          dbState.products[i] = {
            ...prod,
            name: nameObj,
            description: descObj
          };
        }
      }
    }

    if (Array.isArray(dbState.categories)) {
      for (let i = 0; i < dbState.categories.length; i++) {
        const cat = dbState.categories[i];
        const catName = typeof cat.name === 'object' ? { ...cat.name } : { en: cat.name || '', si: '', ta: '' };
        const src = catName.en || catName.si || catName.ta || '';
        if (!src) continue;

        let updated = false;
        if (!catName.en) {
          const resEn = await TranslationService.translate(src, 'en', true, 'Store Category Name', dbState, () => {});
          if (resEn.translation) { catName.en = resEn.translation; updated = true; actionCounter++; }
        }
        if (!catName.si) {
          const resSi = await TranslationService.translate(src, 'si', true, 'Store Category Name', dbState, () => {});
          if (resSi.translation) { catName.si = resSi.translation; updated = true; actionCounter++; }
        }
        if (!catName.ta) {
          const resTa = await TranslationService.translate(src, 'ta', true, 'Store Category Name', dbState, () => {});
          if (resTa.translation) { catName.ta = resTa.translation; updated = true; actionCounter++; }
        }
        if (updated) {
          dbState.categories[i] = { ...cat, name: catName };
        }
      }
    }

    await writeDatabase(dbState);

    return res.json({
      success: true,
      processedActions: actionCounter,
      products: dbState.products,
      categories: dbState.categories,
      msg: `Catalog localization complete (${actionCounter} fields updated using Glossary-First priority).`
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export const handleTranslateCmsAll = adaptHandler(async (_req, res) => {
  try {
    const dbState = readDatabase();
    if (!dbState.config) {
      return res.status(400).json({ success: false, error: 'Store configuration not found' });
    }

    const translatableKeys = [
      'heroBadge', 'description', 'heroBtnPrimary', 'heroBtnSecondary',
      'heroStat1Val', 'heroStat1Lbl', 'heroStat2Val', 'heroStat2Lbl', 'heroStat3Val', 'heroStat3Lbl',
      'categoriesSectionTag', 'categoriesSectionTitle', 'categoriesSectionDesc',
      'aboutSectionTag', 'aboutSectionBtn', 'aboutSectionBadgeTitle', 'aboutSectionBadgeDesc',
      'productsSectionTag', 'productsSectionTitle', 'productsSectionBtn', 'productCardPriceLbl', 'productCardBtn',
      'glossarySectionTag', 'glossarySectionTitle', 'glossarySectionDesc',
      'aboutPageTag', 'aboutFocusDesc', 'aboutText', 'aboutTitle',
      'aboutAward1Title', 'aboutAward1Desc', 'aboutAward2Title', 'aboutAward2Desc',
      'aboutPractice1Title', 'aboutPractice1Desc', 'aboutPractice2Title', 'aboutPractice2Desc', 'aboutPractice3Title', 'aboutPractice3Desc',
      'contactOfficeTitle', 'contactHoursDesc', 'contactMapTitle', 'contactMapCoords',
      'contactWelcomeTag', 'contactGreetingTitle', 'contactGreetingDesc',
      'footerDescription', 'title',
      'homePromoBannerTag', 'homePromoBannerTitle', 'homePromoBannerSubtitle', 'homePromoBannerBtnText',
      'latestProductsTagline', 'latestProductsTitle', 'latestProductsSubtitle'
    ];

    let actionsCompleted = 0;

    for (const key of translatableKeys) {
      const rawVal = dbState.config[key];
      if (!rawVal) continue;

      let englishText = '';
      let currentSi = '';
      let currentTa = '';

      if (typeof rawVal === 'string') {
        englishText = rawVal;
      } else if (typeof rawVal === 'object') {
        englishText = rawVal.en || '';
        currentSi = rawVal.si || '';
        currentTa = rawVal.ta || '';
      }

      if (!englishText.trim()) continue;

      let updated = false;
      let siText = currentSi;
      let taText = currentTa;

      if (!currentSi) {
        const resSi = await translateEnglishToTarget(englishText, 'si', dbState);
        siText = resSi.translation;
        updated = true;
      }

      if (!currentTa) {
        const resTa = await translateEnglishToTarget(englishText, 'ta', dbState);
        taText = resTa.translation;
        updated = true;
      }

      if (updated) {
        dbState.config[key] = {
          en: englishText,
          si: siText,
          ta: taText
        };
        actionsCompleted++;
      }
    }

    if (actionsCompleted > 0) {
      await writeDatabase(dbState);
    }

    return res.json({
      success: true,
      processedActions: actionsCompleted,
      message: `CMS Bulk Translation complete. Updated ${actionsCompleted} fields.`,
      config: dbState.config
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

