import { Hono } from 'hono';
import { adaptHandler, getNeonSql, isUseNeon } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { CANONICAL_SYSTEM_TENANT_ID, isDefaultTenantIdentifier } from '../../../utils/idGenerator';
import { mapStoreConfigToOnboardingDraft } from '../../services/initialStoreSetupService';
import {
  VALID_ONBOARDING_STEPS,
  isOnboardingOperatorRole,
  resolveOnboardingTarget,
  safeDeepMerge,
  validateDraftStructure
} from './onboardingHelpers';

export function registerOnboardingDraftRoutes(router: Hono): void {
  // GET /api/v1/onboarding/draft - Retrieve onboarding draft (MerchantAdmin pre-completion) or live configuration (SuperAdmin permanent access)
  router.get('/onboarding/draft', EdgeAuthService.middleware('MerchantAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      if (!user || !isOnboardingOperatorRole(user.role)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Onboarding draft access requires MerchantAdmin or SuperAdmin role.' });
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
      if (tenantId === CANONICAL_SYSTEM_TENANT_ID) {
        return res.status(400).json({
          success: false,
          code: 'RESERVED_SYSTEM_TENANT',
          error: `Tenant '${CANONICAL_SYSTEM_TENANT_ID}' is reserved for platform operations and has no vendor storefront configuration.`
        });
      }

      const sql = getNeonSql();
      if (!sql || !isUseNeon()) {
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Authoritative database is unavailable to verify onboarding draft access.'
        });
      }

      let tenantRow: any = null;
      let draftRecord: any = null;
      let liveConfigData: Record<string, any> | null = null;
      let revisionsCount = 0;

      try {
        const tenantRows = await sql`
          SELECT id, name, domain, plan_type, lifecycle_status,
                 onboarding_status, onboarding_completed_at, setup_template_version, config_version
          FROM tenants
          WHERE id = ${tenantId} OR system_uid = ${tenantId}
          LIMIT 1;
        `;
        if (!tenantRows || tenantRows.length === 0) {
          return res.status(404).json({
            success: false,
            code: 'TENANT_NOT_FOUND',
            error: 'Tenant record not found.'
          });
        }
        tenantRow = tenantRows[0];

        if (!isSuperAdmin && tenantRow.onboarding_status === 'COMPLETED') {
          return res.status(403).json({
            success: false,
            code: 'ONBOARDING_ALREADY_COMPLETED',
            error: 'Forbidden: Onboarding drafts cannot be accessed after store onboarding has been completed.'
          });
        }

        const resolvedDbTenantId = String(tenantRow.id || tenantId);

        const rows = await sql`
          SELECT draft_data, current_step, updated_at
          FROM tenant_onboarding_drafts
          WHERE tenant_id = ${resolvedDbTenantId} OR tenant_id = ${tenantId}
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          draftRecord = rows[0];
        }

        if (isSuperAdmin) {
          const storeKey = isDefaultTenantIdentifier(resolvedDbTenantId) ? 'default' : resolvedDbTenantId;
          const cfgRows = await sql`
            SELECT data, updated_at
            FROM store_config
            WHERE store_key = ${storeKey} OR (tenant_id = ${resolvedDbTenantId} AND store_key != 'default')
            ORDER BY CASE WHEN store_key = ${storeKey} THEN 0 ELSE 1 END ASC
            LIMIT 1;
          `;
          if (cfgRows && cfgRows.length > 0 && cfgRows[0].data) {
            liveConfigData = typeof cfgRows[0].data === 'string'
              ? JSON.parse(cfgRows[0].data)
              : cfgRows[0].data;
          }

          try {
            const revRows = await sql`
              SELECT COUNT(*)::int AS cnt
              FROM store_config_revisions
              WHERE tenant_id = ${resolvedDbTenantId};
            `;
            revisionsCount = Number(revRows?.[0]?.cnt || 0);
          } catch {}
        }
      } catch (dbErr: any) {
        console.error('[OnboardingRouter] Draft retrieval DB failure:', dbErr.message);
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Database error retrieving onboarding draft.'
        });
      }

      const rawSavedDraft = draftRecord?.draft_data
        ? (typeof draftRecord.draft_data === 'string' ? JSON.parse(draftRecord.draft_data) : draftRecord.draft_data)
        : {};

      let draft = rawSavedDraft;
      if (isSuperAdmin) {
        if (liveConfigData && Object.keys(liveConfigData).length > 0) {
          const mappedFromLive = mapStoreConfigToOnboardingDraft(liveConfigData, tenantRow);
          draft = tenantRow.onboarding_status === 'COMPLETED'
            ? mappedFromLive
            : safeDeepMerge(mappedFromLive, rawSavedDraft);
        } else if (!rawSavedDraft || Object.keys(rawSavedDraft).length === 0) {
          draft = mapStoreConfigToOnboardingDraft({}, tenantRow);
        }
      }

      const currentStep = draftRecord?.current_step || 'business_profile';
      const updatedAt = draftRecord?.updated_at || null;

      return res.status(200).json({
        success: true,
        mode: isSuperAdmin ? 'SUPERADMIN_MAINTENANCE' : 'INITIAL_SETUP',
        draft,
        currentStep,
        updatedAt,
        revisionsCount,
        tenant: {
          id: String(tenantRow.id || tenantId),
          name: String(tenantRow.name || 'Vendor Store'),
          domain: tenantRow.domain || null,
          planType: String(tenantRow.plan_type || 'free_trial'),
          lifecycleStatus: String(
            tenantRow.lifecycle_status || (tenantRow.onboarding_status === 'COMPLETED' ? 'ACTIVE' : 'PROVISIONED')
          ),
          onboardingStatus: String(tenantRow.onboarding_status || 'PENDING_SETUP'),
          onboardingCompletedAt: tenantRow.onboarding_completed_at || null,
          setupTemplateVersion: tenantRow.setup_template_version || null,
          configVersion: Number(tenantRow.config_version || 1)
        }
      });
    } catch (err: any) {
      console.error('[OnboardingRouter] Draft retrieval failed:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to retrieve onboarding draft.' });
    }
  }));

  // PUT /api/v1/onboarding/draft - Validate and save draft business information
  router.put('/onboarding/draft', EdgeAuthService.middleware('MerchantAdmin'), adaptHandler(async (req, res) => {
    try {
      const user = (req as any).user;
      if (!user || !isOnboardingOperatorRole(user.role)) {
        return res.status(403).json({ success: false, error: 'Forbidden: Onboarding draft updates require MerchantAdmin or SuperAdmin role.' });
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
      if (tenantId === CANONICAL_SYSTEM_TENANT_ID) {
        return res.status(400).json({
          success: false,
          code: 'RESERVED_SYSTEM_TENANT',
          error: `Tenant '${CANONICAL_SYSTEM_TENANT_ID}' is reserved for platform operations.`
        });
      }

      const sql = getNeonSql();
      if (!sql || !isUseNeon()) {
        return res.status(503).json({ success: false, error: 'Database connection unavailable for draft persistence.' });
      }

      let dbTenantId = tenantId;
      try {
        const tenantRows = await sql`
          SELECT id, onboarding_status FROM tenants
          WHERE id = ${tenantId} OR system_uid = ${tenantId}
          LIMIT 1;
        `;
        if (!tenantRows || tenantRows.length === 0) {
          return res.status(404).json({
            success: false,
            code: 'TENANT_NOT_FOUND',
            error: 'Tenant record not found.'
          });
        }
        dbTenantId = String(tenantRows[0].id || tenantId);

        if (!isSuperAdmin && tenantRows[0].onboarding_status === 'COMPLETED') {
          return res.status(400).json({
            success: false,
            code: 'ONBOARDING_ALREADY_COMPLETED',
            error: 'Forbidden: Draft operations are disabled after store onboarding has been completed.'
          });
        }
      } catch (chkErr: any) {
        console.error('[OnboardingRouter] Onboarding status check failed:', chkErr.message);
        return res.status(503).json({
          success: false,
          code: 'ONBOARDING_STATUS_UNAVAILABLE',
          error: 'ONBOARDING_STATUS_UNAVAILABLE',
          message: 'Database error verifying onboarding state.'
        });
      }

      const body = req.body || {};
      const incomingDraft = body.draftData || body.draft || {};
      const currentStep = body.currentStep || body.step || 'business_profile';

      if (!VALID_ONBOARDING_STEPS.includes(currentStep)) {
        return res.status(400).json({ success: false, error: `Invalid currentStep. Allowed: ${VALID_ONBOARDING_STEPS.join(', ')}` });
      }

      if (typeof incomingDraft !== 'object' || Array.isArray(incomingDraft) || incomingDraft === null) {
        return res.status(400).json({ success: false, error: 'Invalid draftData payload format. Must be an object.' });
      }

      const validationResult = validateDraftStructure(incomingDraft);
      if (!validationResult.valid) {
        return res.status(400).json({ success: false, error: validationResult.error });
      }

      const selectedIndustry = incomingDraft.industry || incomingDraft.industryId || incomingDraft.industrySelection?.industryId;
      if (selectedIndustry && typeof selectedIndustry === 'string') {
        try {
          const indRows = await sql`
            SELECT 1 FROM industry_seed_templates
            WHERE industry_id = ${selectedIndustry} OR id = ${selectedIndustry}
            LIMIT 1;
          `;
          if (!indRows || indRows.length === 0) {
            return res.status(400).json({
              success: false,
              code: 'INVALID_INDUSTRY_TEMPLATE',
              error: `Selected industry template '${selectedIndustry}' does not exist in database records.`
            });
          }
        } catch (indErr: any) {
          console.warn('[OnboardingRouter] Industry validation warning:', indErr.message);
        }
      }

      let existingDraftData = {};
      try {
        const existingRows = await sql`
          SELECT draft_data FROM tenant_onboarding_drafts
          WHERE tenant_id = ${dbTenantId}
          LIMIT 1;
        `;
        if (existingRows && existingRows.length > 0 && existingRows[0].draft_data) {
          existingDraftData = typeof existingRows[0].draft_data === 'string'
            ? JSON.parse(existingRows[0].draft_data)
            : existingRows[0].draft_data;
        }
      } catch (fetchErr: any) {
        console.warn('[OnboardingRouter] Existing draft fetch warning:', fetchErr.message);
      }

      const mergedDraftData = safeDeepMerge(existingDraftData, incomingDraft);
      const draftJson = JSON.stringify(mergedDraftData);
      if (draftJson.length > 64 * 1024) {
        return res.status(413).json({ success: false, error: 'Payload too large. Onboarding draft exceeds 64KB limit.' });
      }

      await sql`
        INSERT INTO tenant_onboarding_drafts (tenant_id, draft_data, current_step, updated_at)
        VALUES (${dbTenantId}, ${draftJson}::jsonb, ${currentStep}, CURRENT_TIMESTAMP)
        ON CONFLICT (tenant_id)
        DO UPDATE SET
          draft_data = EXCLUDED.draft_data,
          current_step = EXCLUDED.current_step,
          updated_at = CURRENT_TIMESTAMP;
      `;

      return res.status(200).json({
        success: true,
        mode: isSuperAdmin ? 'SUPERADMIN_MAINTENANCE' : 'INITIAL_SETUP',
        message: 'Onboarding draft saved successfully with deep merge.',
        draft: mergedDraftData,
        currentStep
      });
    } catch (err: any) {
      console.error('[OnboardingRouter] Draft save failed:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to save onboarding draft: ' + err.message });
    }
  }));
}
