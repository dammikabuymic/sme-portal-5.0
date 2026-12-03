import { Hono } from 'hono';
import { VALID_TEMPLATES_MAP, normalizeTemplateId } from './themeTemplateCatalog';
import { registerThemeConfigRoutes } from './themeConfigRoutes';
import { registerThemeTemplateRoutes } from './themeTemplateRoutes';

export { VALID_TEMPLATES_MAP, normalizeTemplateId };

export function createThemeRouter() {
  const router = new Hono();

  registerThemeConfigRoutes(router);
  registerThemeTemplateRoutes(router);

  return router;
}
