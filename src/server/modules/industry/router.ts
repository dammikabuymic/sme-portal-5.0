import { Hono } from 'hono';
import { adaptHandler, readDatabase, isUseNeon, getNeonSql } from '../../kernel';
import {
  MASTER_INDUSTRY_GROUPS,
  CANONICAL_INDUSTRY_TYPES,
  getIndustryProfile,
  getMasterGroupForIndustry,
  registerRuntimeIndustryTemplates
} from '../../../data/industryProfiles';
import { refreshCacheFromRelational } from '../../database/initDb';
import { EdgeAuthService } from '../../../services/authService';
import { getInstallationIdentity, isProductionEnvironment } from '../../core/environment';
import {
  getAllTenantsInStore,
  tenantContextMiddleware,
  requireOnboardingCompleted,
  resolveStrictCallerTenant
} from '../../middleware/tenantGuard';
import { IndustrySeedService } from '../../services/industrySeedService';
import { isDefaultTenantIdentifier, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { registerIndustrySampleDataRoutes } from './industrySampleDataRoutes';

export function createIndustryRouter() {
  const router = new Hono();

  // GET /industries - List all SME industry profiles from database-backed seed templates
  router.get('/industries', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    c.header('Pragma', 'no-cache');
    try {
      if (isUseNeon() && getNeonSql()) {
        await refreshCacheFromRelational();
      }
      const db = readDatabase();
      const dbTemplates = await IndustrySeedService.listTemplates().catch(() => []);
      registerRuntimeIndustryTemplates(dbTemplates);

      const activeIndustryId = db.config?.industry || 'spices_condiments';
      const activeIndustryProfile = getIndustryProfile(activeIndustryId);
      const activeMasterGroup = getMasterGroupForIndustry(activeIndustryId);

      const canonicalSet = new Set<string>(CANONICAL_INDUSTRY_TYPES as string[]);
      const canonicalList = [
        ...CANONICAL_INDUSTRY_TYPES.map(id => getIndustryProfile(id)),
        ...dbTemplates
          .filter(t => t?.id && !canonicalSet.has(t.id))
          .map(t => getIndustryProfile(t.id))
      ];

      return c.json({
        success: true,
        activeIndustryId,
        activeIndustryProfile,
        activeMasterGroup,
        masterGroups: MASTER_INDUSTRY_GROUPS,
        canonicalIndustries: canonicalList,
        industries: dbTemplates,
        industryAttributes: db.industryAttributes || [],
        config: db.config
      });
    } catch (err: any) {
      return c.json({ error: 'Failed to retrieve industries', details: err.message }, 500);
    }
  });

  // GET /industries/active - Get current active industry configuration from PostgreSQL
  router.get('/industries/active', async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    c.header('Pragma', 'no-cache');
    try {
      if (isUseNeon() && getNeonSql()) {
        await refreshCacheFromRelational(true);
      }
      const db = readDatabase();
      let activeIndustryId = db.config?.industry || 'spices_condiments';
      if (isUseNeon() && getNeonSql()) {
        try {
          const activeRows = await getNeonSql()`SELECT industry_id FROM industries WHERE is_active = TRUE LIMIT 1`;
          if (activeRows && activeRows.length > 0 && activeRows[0].industry_id) {
            activeIndustryId = activeRows[0].industry_id;
          }
        } catch {}
      }
      const activeTmpl = await IndustrySeedService.getTemplate(activeIndustryId).catch(() => null);
      if (activeTmpl) {
        registerRuntimeIndustryTemplates([activeTmpl]);
      }
      const activeIndustryProfile = getIndustryProfile(activeIndustryId);
      const activeMasterGroup = getMasterGroupForIndustry(activeIndustryId);
      const activeAttributes = (db.industryAttributes || []).filter((a: any) => a.industry_id === activeIndustryId);

      return c.json({
        success: true,
        activeIndustryId,
        activeIndustryProfile,
        activeMasterGroup,
        activeAttributes,
        activeTemplate: activeTmpl,
        config: db.config
      });
    } catch (err: any) {
      return c.json({ error: 'Failed to retrieve active industry from database', details: err.message }, 500);
    }
  });

  // GET /industries/preview - Preview the impact of switching industry before applying
  router.get('/industries/preview', EdgeAuthService.middleware('MerchantAdmin'), async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const industryId = c.req.query('industryId');
      if (!industryId) {
        return c.json({ error: 'MISSING_PARAM', message: "Query parameter 'industryId' is required." }, 400);
      }
      const tenantId = c.req.header('x-tenant-id') || 'default-tenant';
      const preview = await IndustrySeedService.getSwitchPreview(tenantId, industryId);
      return c.json({ success: true, preview });
    } catch (err: any) {
      const status = err.message?.includes('TEMPLATE_NOT_FOUND') ? 404 : 500;
      return c.json({ error: 'PREVIEW_FAILED', message: err.message }, status);
    }
  });

  // GET /industries/merchants - List merchant websites for Super Admin management from authoritative DB
  router.get('/industries/merchants', EdgeAuthService.middleware('SuperAdmin'), async (c) => {
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    try {
      const db = readDatabase();
      const activeIndustry = db.config?.industry || '';
      const activeProfile = getIndustryProfile(activeIndustry);
      const activeGroup = getMasterGroupForIndustry(activeIndustry);
      const currentPlan = getInstallationIdentity().configuredPlan;
      const neonSql = getNeonSql();

      if (isUseNeon() && neonSql) {
        const tenantRows = await neonSql`SELECT * FROM tenants ORDER BY created_at ASC;`;
        const prodCounts = await neonSql`SELECT tenant_id, COUNT(*)::int as cnt FROM products GROUP BY tenant_id;`;
        const catCounts = await neonSql`SELECT tenant_id, COUNT(*)::int as cnt FROM categories GROUP BY tenant_id;`;
        const prodMap = new Map<string, number>();
        for (const r of prodCounts as any[]) {
          const key = resolveCanonicalTenantId(r.tenant_id);
          prodMap.set(key, (prodMap.get(key) || 0) + Number(r.cnt));
        }
        const catMap = new Map<string, number>();
        for (const r of catCounts as any[]) {
          const key = resolveCanonicalTenantId(r.tenant_id);
          catMap.set(key, (catMap.get(key) || 0) + Number(r.cnt));
        }

        const merchants = tenantRows.map((row: any) => {
          const tId = row.id;
          const isDef = isDefaultTenantIdentifier(tId);
          const ind = isDef ? activeIndustry : (row.industry_id || activeIndustry);
          const prof = getIndustryProfile(ind);
          const grp = getMasterGroupForIndustry(ind);
          const countKey = resolveCanonicalTenantId(tId);
          return {
            id: tId,
            name: (isDef ? (typeof db.config?.title === 'object' ? db.config.title.en : db.config?.title) || db.config?.siteName : null) || row.name,
            domain: isDef ? (db.config?.hostingDomain || '') : (row.domain || ''),
            industry: ind,
            industryName: prof?.name?.en || '',
            masterGroup: grp?.name?.en || '',
            masterGroupId: grp?.id || '',
            workflowType: (isDef ? db.config?.workflowType : undefined) || prof?.workflowType || 'ecommerce',
            defaultUnit: (isDef ? db.config?.defaultUnit : undefined) || prof?.defaultUnit || 'Unit',
            planType: row.plan_type || currentPlan,
            categoriesCount: catMap.get(countKey) || 0,
            productsCount: prodMap.get(countKey) || 0,
            status: 'active',
            updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString()
          };
        });

        return c.json({ success: true, merchants });
      } else if (isProductionEnvironment()) {
        return c.json({ error: 'DATABASE_UNAVAILABLE', message: 'Authoritative database connection unavailable in production.' }, 503);
      }

      const storeTenants = getAllTenantsInStore();
      const merchants = storeTenants.map((t) => {
        const isDef = isDefaultTenantIdentifier(t.id);
        const prof = isDef ? activeProfile : undefined;
        const grp = isDef ? activeGroup : undefined;
        return {
          id: t.id,
          name: (isDef ? ((typeof db.config?.title === 'object' ? db.config.title.en : db.config?.title) || db.config?.siteName) : null) || t.name,
          domain: isDef ? (db.config?.hostingDomain || '') : '',
          industry: isDef ? activeIndustry : '',
          industryName: prof?.name?.en || '',
          masterGroup: grp?.name?.en || '',
          masterGroupId: grp?.id || '',
          workflowType: (isDef ? db.config?.workflowType : undefined) || prof?.workflowType || 'ecommerce',
          defaultUnit: (isDef ? db.config?.defaultUnit : undefined) || prof?.defaultUnit || 'Unit',
          planType: t.planType || currentPlan,
          categoriesCount: (db.categories || []).filter((cat: any) => resolveCanonicalTenantId(cat.tenantId) === resolveCanonicalTenantId(t.id)).length,
          productsCount: (db.products || []).filter((p: any) => resolveCanonicalTenantId(p.tenantId) === resolveCanonicalTenantId(t.id)).length,
          status: 'active',
          updatedAt: new Date().toISOString()
        };
      });

      return c.json({
        success: true,
        merchants
      });
    } catch (err: any) {
      return c.json({ error: 'Failed to list merchant websites', details: err.message }, 500);
    }
  });

  // POST /industries/active - Switch operating industry & atomically seed database-authoritative sample data
  router.post('/industries/active', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId: strictTenantId, isSuperAdmin } = resolveStrictCallerTenant({
        user: (req as any).user,
        headerTenant: req.headers['x-tenant-id'] as string | undefined,
        queryTenant: req.query?.tenantId as string | undefined,
        bodyTenant: req.body?.tenantId as string | undefined
      });

      const { industryId, shouldAdaptContent = true, shouldSeedSampleData = true } = req.body || {};
      if (!industryId) {
        return res.status(400).json({ error: 'MISSING_INDUSTRY_ID', message: 'Missing required field: industryId' });
      }

      const adminUser = (req as any).user?.email || (req as any).user?.name || 'Admin Authority';

      const result = await IndustrySeedService.executeSwitch({
        tenantId: strictTenantId,
        industryId,
        shouldAdaptContent: Boolean(shouldAdaptContent),
        shouldSeedSampleData: Boolean(shouldSeedSampleData),
        adminUser,
        authorizedBySuperAdmin: isSuperAdmin
      });

      return res.status(200).json(result);
    } catch (err: any) {
      console.error('[OmniStore] Industry switch failed:', err.message);
      const isTemplateNotFound = err.message?.includes('TEMPLATE_NOT_FOUND');
      const isFailClosed = err.message?.includes('FAIL_CLOSED');
      const statusCode = err.statusCode || err.status || (isTemplateNotFound ? 404 : (isFailClosed ? 503 : 500));
      const code = err.code || (isTemplateNotFound ? 'TEMPLATE_NOT_FOUND' : (isFailClosed ? 'DATABASE_UNAVAILABLE' : 'INDUSTRY_SWITCH_FAILED'));
      return res.status(statusCode).json({
        success: false,
        code,
        error: code,
        message: err.message
      });
    }
  }));

  registerIndustrySampleDataRoutes(router);

  return router;
}
