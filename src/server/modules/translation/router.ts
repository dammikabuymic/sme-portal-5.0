import { Hono } from 'hono';
import { 
  handleTranslate, 
  handleHealth, 
  handleDirectTranslate, 
  handleLookup, 
  handleSubmit, 
  handleSync 
} from './handlers/ctsHandlers';
import { 
  handleGetGlossary,
  handleAddGlossary,
  handleDeleteGlossary,
  handleUpsertIndustryGlossary,
  handleUpsertDictionary,
  handleSyncNow, 
  handleGetCache, 
  handleUpdateCache,
  handleDeleteCache,
  handleTestTranslation,
  handlePreTranslateAll, 
  handleTranslateCmsAll 
} from './handlers/catalogHandlers';
import { EdgeAuthService } from '../../../services/authService';
import { tenantContextMiddleware, requireOnboardingCompleted } from '../../middleware/tenantGuard';

export function createTranslationRouter() {
  const router = new Hono();

  // Multilingual 5-Tier Translation Engine Endpoint
  router.post('/translate', handleTranslate);

  // CTS REST Endpoints (mounted on both /api/v1 and /api in app.ts)
  router.get('/translation/health', handleHealth);
  router.post('/translation/translate', handleDirectTranslate);
  router.post('/translation/lookup', handleLookup);
  router.post('/translation/submit', handleSubmit);
  router.get('/translation/sync', handleSync);
  router.post('/translation/test', handleTestTranslation);

  // Catalog & Glossary Administrative Endpoints
  router.get('/translation/glossary', handleGetGlossary);
  router.post('/glossary', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleAddGlossary);
  router.post('/glossary/delete', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleDeleteGlossary);
  router.post('/translation/industry-glossary', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleUpsertIndustryGlossary);
  router.post('/translation/dictionary', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleUpsertDictionary);
  router.post('/translation/sync-now', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleSyncNow);
  router.get('/translation/cache', handleGetCache);
  router.post('/translation/cache/update', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleUpdateCache);
  router.post('/translation/cache/delete', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleDeleteCache);
  router.post('/translation/pre-translate-all', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handlePreTranslateAll);
  router.post('/translation/translate-cms-all', EdgeAuthService.middleware('Staff'), requireOnboardingCompleted(), tenantContextMiddleware, handleTranslateCmsAll);

  return router;
}

