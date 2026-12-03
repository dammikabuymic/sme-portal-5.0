import { Hono } from 'hono';
import { adaptHandler, getNeonSql, isUseNeon } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { VALID_ONBOARDING_STATUSES } from '../../middleware/tenantGuard';
import { CANONICAL_SYSTEM_TENANT_ID, CANONICAL_DEFAULT_TENANT_ID, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { isOnboardingOperatorRole, resolveOnboardingTarget } from './onboardingHelpers';
import { CANONICAL_INDUSTRY_TYPES, INDUSTRY_PROFILES } from '../../../data/industryProfiles';

export function registerOnboardingStatusRoutes(router: Hono): void {
  // GET /api/v1/onboarding/tenants - List vendor tenants accessible for SuperAdmin maintenance
  router.get('/onboarding/tenants', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      if (!user || user.role !== 'SuperAdmin') {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_SUPERADMIN_ONLY',
          error: 'Forbidden: Only SuperAdmin can list platform vendor tenants.'
        });
      }

      const sql = getNeonSql();
      if (!sql || !isUseNeon()) {
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Authoritative database is unavailable to list vendor tenants.'
        });
      }

      try {
        const rows = await sql`
          SELECT id, system_uid, name, domain, plan_type, status, lifecycle_status,
                 onboarding_status, onboarding_completed_at, setup_template_version,
                 config_version, created_at, updated_at
          FROM tenants
          WHERE id != ${CANONICAL_SYSTEM_TENANT_ID}
          ORDER BY created_at ASC, id ASC;
        `;

        const tenants = (rows || []).map((r: any) => ({
          id: String(r.id),
          systemUid: String(r.system_uid || r.id),
          name: String(r.name || 'Vendor Store'),
          domain: r.domain || null,
          planType: String(r.plan_type || 'free_trial'),
          status: String(r.status || 'active'),
          lifecycleStatus: String(
            r.lifecycle_status || (r.onboarding_status === 'COMPLETED' ? 'ACTIVE' : 'PROVISIONED')
          ),
          onboardingStatus: String(r.onboarding_status || 'PENDING_SETUP'),
          onboardingCompletedAt: r.onboarding_completed_at || null,
          setupTemplateVersion: r.setup_template_version || null,
          configVersion: Number(r.config_version || 1),
          createdAt: r.created_at || null,
          updatedAt: r.updated_at || null
        }));

        return res.status(200).json({
          success: true,
          tenants
        });
      } catch (dbErr: any) {
        console.error('[OnboardingRouter] Tenants list DB query failed:', dbErr.message);
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Database error listing vendor tenants.'
        });
      }
    } catch (err: any) {
      console.error('[OnboardingRouter] Tenants retrieval failed:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to retrieve vendor tenants.' });
    }
  }));

  // GET /api/v1/onboarding/status - Retrieve authoritative merchant onboarding status & role access mode
  router.get('/onboarding/status', EdgeAuthService.middleware('MerchantAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      if (!user || !isOnboardingOperatorRole(user.role)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Onboarding access requires MerchantAdmin or SuperAdmin role.' });
      }

      let target: { tenantId: string; isSuperAdmin: boolean };
      try {
        target = resolveOnboardingTarget(req, user);
      } catch (tenantErr: any) {
        return res.status(tenantErr.status || 403).json({
          success: false,
          code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          error: tenantErr.message
        });
      }

      const { tenantId, isSuperAdmin } = target;
      const sql = getNeonSql();

      if (!sql || !isUseNeon()) {
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Authoritative database is unavailable to verify onboarding status.'
        });
      }

      const canonicalTenantId = resolveCanonicalTenantId(tenantId);
      let tenantRecord: any = null;
      try {
        const rows = await sql`
          SELECT id, name, plan_type, domain, lifecycle_status,
                 onboarding_status, onboarding_completed_at, setup_template_version, config_version
          FROM tenants
          WHERE id = ${tenantId} OR system_uid = ${tenantId} OR id = ${canonicalTenantId} OR system_uid = ${canonicalTenantId}
          ORDER BY CASE WHEN id = ${tenantId} THEN 0 WHEN id = ${canonicalTenantId} THEN 1 ELSE 2 END
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          tenantRecord = rows[0];
        }
      } catch (dbErr: any) {
        console.error('[OnboardingRouter] DB query failed:', dbErr.message);
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Database error retrieving onboarding status.'
        });
      }

      if (!tenantRecord) {
        try {
          const fallbackRows = await sql`
            SELECT id, name, plan_type, domain, lifecycle_status,
                   onboarding_status, onboarding_completed_at, setup_template_version, config_version
            FROM tenants
            WHERE id = ${CANONICAL_DEFAULT_TENANT_ID} OR system_uid = ${CANONICAL_DEFAULT_TENANT_ID}
            LIMIT 1;
          `;
          if (fallbackRows && fallbackRows.length > 0) {
            tenantRecord = fallbackRows[0];
          }
        } catch {}
      }

      if (!tenantRecord) {
        return res.status(404).json({
          success: false,
          code: 'TENANT_NOT_FOUND',
          error: 'Tenant record not found.'
        });
      }

      const rawStatus = tenantRecord.onboarding_status;
      if (!rawStatus || !(VALID_ONBOARDING_STATUSES as readonly string[]).includes(rawStatus)) {
        return res.status(403).json({
          success: false,
          code: 'STORE_SETUP_REQUIRED',
          error: 'STORE_SETUP_REQUIRED',
          message: 'Store onboarding status is missing or unverified.'
        });
      }

      const onboardingStatus = rawStatus;
      const onboardingCompletedAt = tenantRecord.onboarding_completed_at || null;
      const setupTemplateVersion = tenantRecord.setup_template_version || null;

      return res.status(200).json({
        success: true,
        onboardingStatus,
        onboardingCompletedAt,
        setupTemplateVersion,
        tenantId: String(tenantRecord.id || tenantId),
        tenantName: tenantRecord.name || null,
        domain: tenantRecord.domain || null,
        planType: tenantRecord.plan_type || null,
        lifecycleStatus: tenantRecord.lifecycle_status || null,
        configVersion: Number(tenantRecord.config_version || 1),
        mode: isSuperAdmin ? 'SUPERADMIN_MAINTENANCE' : 'INITIAL_SETUP',
        canAccessOnboarding: isSuperAdmin ? true : onboardingStatus !== 'COMPLETED'
      });
    } catch (err: any) {
      console.error('[OnboardingRouter] Status retrieval failed:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to retrieve onboarding status.' });
    }
  }));

  // GET /api/v1/onboarding/templates - Return database-only industry templates
  router.get('/onboarding/templates', EdgeAuthService.middleware('MerchantAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      if (!user || !isOnboardingOperatorRole(user.role)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Onboarding templates require MerchantAdmin or SuperAdmin role.' });
      }

      let target: { tenantId: string; isSuperAdmin: boolean };
      try {
        target = resolveOnboardingTarget(req, user);
      } catch (tenantErr: any) {
        return res.status(tenantErr.status || 403).json({
          success: false,
          code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          error: tenantErr.message
        });
      }

      const sql = getNeonSql();
      if (!sql || !isUseNeon()) {
        return res.status(503).json({ success: false, error: 'Database connection unavailable for template retrieval.' });
      }

      if (!target.isSuperAdmin) {
        try {
          const tenantRows = await sql`
            SELECT onboarding_status FROM tenants
            WHERE id = ${target.tenantId} OR system_uid = ${target.tenantId}
            LIMIT 1;
          `;
          if (tenantRows && tenantRows.length > 0 && tenantRows[0].onboarding_status === 'COMPLETED') {
            return res.status(403).json({
              success: false,
              code: 'ONBOARDING_ALREADY_COMPLETED',
              error: 'Forbidden: MerchantAdmin onboarding templates cannot be accessed after store onboarding has been completed.'
            });
          }
        } catch {
          return res.status(503).json({
            success: false,
            code: 'ONBOARDING_STATUS_UNAVAILABLE',
            error: 'Database error verifying onboarding access.'
          });
        }
      }

      let templates: any[] = [];
      try {
        const rows = await sql`
          SELECT id, industry_id, group_id, name, description, icon_name, workflow_type,
                 pricing_model, inventory_model, shipping_workflow, hero_badge, hero_slogan,
                 hero_subtext, content_defaults, version
          FROM industry_seed_templates
          ORDER BY group_id ASC, id ASC;
        `;
        if (rows && rows.length > 0) {
          templates = rows.map((r: any) => ({
            id: r.industry_id || r.id,
            groupId: r.group_id,
            name: typeof r.name === 'string' ? JSON.parse(r.name) : r.name,
            description: typeof r.description === 'string' ? JSON.parse(r.description) : r.description,
            iconName: r.icon_name,
            workflowType: r.workflow_type,
            pricingModel: r.pricing_model,
            inventoryModel: r.inventory_model,
            shippingWorkflow: r.shipping_workflow,
            heroBadge: typeof r.hero_badge === 'string' ? JSON.parse(r.hero_badge) : r.hero_badge,
            heroSlogan: typeof r.hero_slogan === 'string' ? JSON.parse(r.hero_slogan) : r.hero_slogan,
            heroSubtext: typeof r.hero_subtext === 'string' ? JSON.parse(r.hero_subtext) : r.hero_subtext,
            version: r.version || '1.0.0'
          }));
        }
      } catch (dbErr: any) {
        console.error('[OnboardingRouter] Templates DB query failed:', dbErr.message);
        return res.status(503).json({ success: false, error: 'Database error retrieving industry templates.' });
      }

      if (templates.length === 0) {
        return res.status(404).json({ success: false, error: 'No database industry templates found.' });
      }

      const existingIds = new Set(templates.map((t: any) => String(t.id)));
      for (const cid of CANONICAL_INDUSTRY_TYPES) {
        if (existingIds.has(cid)) continue;
        const profile = INDUSTRY_PROFILES[cid];
        if (!profile) continue;
        templates.push({
          id: profile.id,
          groupId: profile.group,
          name: profile.name,
          description: profile.description,
          iconName: profile.iconName,
          workflowType: profile.workflowType,
          pricingModel: profile.pricingModel,
          inventoryModel: profile.inventoryModel,
          shippingWorkflow: profile.shippingOrBookingWorkflow,
          heroBadge: profile.heroBadge,
          heroSlogan: profile.heroSlogan,
          heroSubtext: profile.heroSubtext,
          version: '1.0.0'
        });
      }
      templates.sort((a: any, b: any) =>
        String(a.groupId || '').localeCompare(String(b.groupId || '')) || String(a.id || '').localeCompare(String(b.id || ''))
      );

      return res.status(200).json({
        success: true,
        templates
      });
    } catch (err: any) {
      console.error('[OnboardingRouter] Templates retrieval failed:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to retrieve database industry templates.' });
    }
  }));
}
