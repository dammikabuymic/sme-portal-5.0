import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import { getDefaultTenant, clearTenantEntitlementCache } from '../../src/server/middleware/tenantGuard';
import { tenantStore } from '../../src/server/middleware/tenantStore';
import {
  resolveAdminWorkspaceState,
  isTabVisibleInAdminViewMode,
  isConfigSubTabVisibleInAdminViewMode,
  isTabEnabledBySubscription,
  isConfigSubTabEnabledBySubscription,
  isAutoTranslationEnabled,
  isAiDescriptionsEnabled,
  isRiskProfilingEnabled,
  isWhatsappSlipEnabled,
  isBulkCourierEnabled,
  isAuditCsvEnabled
} from '../../src/utils/adminViewMode';
import { withRegressionNeon } from './helpers/regressionNeonMock';

export async function runAdminViewModeSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  // 1. PURE WORKSPACE RESOLVER & TAB/SUBTAB ENTITLEMENT MATRICES
  await test('Workspace Function View Resolver enforces package defaults, ceilings, and tab visibility', () => {
    const now = Date.UTC(2026, 5, 1);
    const futureTrial = new Date(now + 14 * 86400 * 1000).toISOString();

    // Free starter package defaults to 'basic' and permits all 3 views when unrestricted by Super Admin
    const freeState = resolveAdminWorkspaceState({
      tenant: { planType: 'free_trial', trialEndsAt: futureTrial },
      nowMs: now
    });
    assert.strictEqual(freeState.packagePlan, 'free_trial');
    assert.strictEqual(freeState.activeMode, 'basic');
    assert.strictEqual(freeState.maxAllowedMode, 'complete');
    assert.deepStrictEqual(freeState.allowedModes, ['basic', 'moderate', 'complete']);
    assert.strictEqual(freeState.canSwitchMode, true);
    assert.strictEqual(freeState.isTrialExpired, false);

    // Basic package defaults to 'moderate', permits all 3 views when unrestricted by Super Admin
    const basicState = resolveAdminWorkspaceState({
      tenant: { planType: 'basic', trialEndsAt: futureTrial },
      nowMs: now
    });
    assert.strictEqual(basicState.activeMode, 'moderate');
    assert.strictEqual(basicState.maxAllowedMode, 'complete');
    assert.deepStrictEqual(basicState.allowedModes, ['basic', 'moderate', 'complete']);

    // Pro package defaults to 'complete', permits ['basic', 'moderate', 'complete']
    const proState = resolveAdminWorkspaceState({
      tenant: { planType: 'pro', trialEndsAt: futureTrial },
      nowMs: now
    });
    assert.strictEqual(proState.activeMode, 'complete');
    assert.strictEqual(proState.maxAllowedMode, 'complete');
    assert.deepStrictEqual(proState.allowedModes, ['basic', 'moderate', 'complete']);

    // Super Admin restriction caps allowed views regardless of package
    const restrictedModerate = resolveAdminWorkspaceState({
      tenant: { planType: 'pro', trialEndsAt: futureTrial, adminViewMode: 'complete', maxAdminViewMode: 'moderate' },
      nowMs: now
    });
    assert.strictEqual(restrictedModerate.maxAllowedMode, 'moderate');
    assert.strictEqual(restrictedModerate.activeMode, 'moderate');
    assert.deepStrictEqual(restrictedModerate.allowedModes, ['basic', 'moderate']);
    assert.strictEqual(restrictedModerate.canSwitchMode, true);

    const restrictedBasic = resolveAdminWorkspaceState({
      tenant: { planType: 'pro', trialEndsAt: futureTrial, adminViewMode: 'moderate', maxAdminViewMode: 'basic' },
      nowMs: now
    });
    assert.strictEqual(restrictedBasic.maxAllowedMode, 'basic');
    assert.strictEqual(restrictedBasic.activeMode, 'basic');
    assert.deepStrictEqual(restrictedBasic.allowedModes, ['basic']);
    assert.strictEqual(restrictedBasic.canSwitchMode, false);

    // Tab visibility filtering for MerchantAdmin vs SuperAdmin
    assert.strictEqual(isTabVisibleInAdminViewMode('overview', 'basic', 'MerchantAdmin'), true);
    assert.strictEqual(isTabVisibleInAdminViewMode('orders', 'basic', 'MerchantAdmin'), true);
    assert.strictEqual(isTabVisibleInAdminViewMode('products', 'basic', 'MerchantAdmin'), true);
    assert.strictEqual(isTabVisibleInAdminViewMode('inventory', 'basic', 'MerchantAdmin'), false);
    assert.strictEqual(isTabVisibleInAdminViewMode('staff', 'basic', 'MerchantAdmin'), false);
    assert.strictEqual(isTabVisibleInAdminViewMode('inventory', 'moderate', 'MerchantAdmin'), true);
    assert.strictEqual(isTabVisibleInAdminViewMode('staff', 'moderate', 'MerchantAdmin'), false);
    assert.strictEqual(isTabVisibleInAdminViewMode('staff', 'complete', 'MerchantAdmin'), true);
    assert.strictEqual(isTabVisibleInAdminViewMode('audit', 'complete', 'MerchantAdmin'), true);
    assert.strictEqual(isTabVisibleInAdminViewMode('superadmin', 'complete', 'MerchantAdmin'), false);
    assert.strictEqual(isTabVisibleInAdminViewMode('superadmin', 'basic', 'SuperAdmin'), true);

    // Config sub-tab filtering
    assert.strictEqual(isConfigSubTabVisibleInAdminViewMode('general', 'basic', 'MerchantAdmin'), true);
    assert.strictEqual(isConfigSubTabVisibleInAdminViewMode('limits', 'basic', 'MerchantAdmin'), true);
    assert.strictEqual(isConfigSubTabVisibleInAdminViewMode('couriers', 'basic', 'MerchantAdmin'), false);
    assert.strictEqual(isConfigSubTabVisibleInAdminViewMode('couriers', 'moderate', 'MerchantAdmin'), true);
    assert.strictEqual(isConfigSubTabVisibleInAdminViewMode('integrity', 'moderate', 'MerchantAdmin'), false);
    assert.strictEqual(isConfigSubTabVisibleInAdminViewMode('integrity', 'complete', 'MerchantAdmin'), true);

    // Subscription feature flags and limits strictly overwrite enabled functions even in Advance (complete) view
    const gatedConfig = {
      featureFlags: [
        { feature_key: 'coupons_promotions', enabled: false },
        { feature_key: 'translation_cts', enabled: false },
        { feature_key: 'site_templates', enabled: false },
        { feature_key: 'cloudinary_media', enabled: false },
        { feature_key: 'logistics_delivery', enabled: false },
        { feature_key: 'reports_analytics', enabled: false },
        { feature_key: 'ai_content_gen', enabled: false }
      ],
      enableAiDescriptions: false,
      enableAutoTranslation: false,
      enableRiskProfiling: false,
      enableWhatsappSlip: false,
      enableBulkCourier: false,
      enableAuditCsv: false
    };
    assert.strictEqual(isTabEnabledBySubscription('promotions', gatedConfig, undefined, 'MerchantAdmin'), false);
    assert.strictEqual(isTabEnabledBySubscription('glossary', gatedConfig, undefined, 'MerchantAdmin'), false);
    assert.strictEqual(isTabEnabledBySubscription('select_template', gatedConfig, undefined, 'MerchantAdmin'), false);
    assert.strictEqual(isTabEnabledBySubscription('cloudinary', gatedConfig, undefined, 'MerchantAdmin'), false);
    assert.strictEqual(isTabEnabledBySubscription('reports', gatedConfig, undefined, 'MerchantAdmin'), false);
    assert.strictEqual(isTabEnabledBySubscription('audit', gatedConfig, undefined, 'MerchantAdmin'), false);
    assert.strictEqual(isConfigSubTabEnabledBySubscription('couriers', gatedConfig, 'MerchantAdmin'), false);
    assert.strictEqual(isConfigSubTabEnabledBySubscription('districts', gatedConfig, 'MerchantAdmin'), false);
    assert.strictEqual(isAutoTranslationEnabled(gatedConfig), false);
    assert.strictEqual(isAiDescriptionsEnabled(gatedConfig), false);
    assert.strictEqual(isRiskProfilingEnabled(gatedConfig), false);
    assert.strictEqual(isWhatsappSlipEnabled(gatedConfig), false);
    assert.strictEqual(isBulkCourierEnabled(gatedConfig), false);
    assert.strictEqual(isAuditCsvEnabled(gatedConfig), false);
    // SuperAdmin remains unaffected
    assert.strictEqual(isTabEnabledBySubscription('promotions', gatedConfig, undefined, 'SuperAdmin'), true);
  });

  // 2. EXPIRED FREE TRIAL RESTRICTION WITHOUT COMMITMENT EXTENSION
  await test('Expired free trial without commitment extension restricts workspace view to basic and disables switching', () => {
    const now = Date.UTC(2026, 5, 1);
    const pastTrial = new Date(now - 2 * 86400 * 1000).toISOString();

    const expiredState = resolveAdminWorkspaceState({
      config: { adminViewMode: 'moderate' },
      tenant: {
        planType: 'free_trial',
        trialEndsAt: pastTrial,
        adminViewMode: 'moderate',
        commitmentExtended: false
      },
      nowMs: now
    });

    assert.strictEqual(expiredState.isTrialExpired, true);
    assert.strictEqual(expiredState.activeMode, 'basic');
    assert.strictEqual(expiredState.maxAllowedMode, 'basic');
    assert.deepStrictEqual(expiredState.allowedModes, ['basic']);
    assert.strictEqual(expiredState.canSwitchMode, false);
    assert.strictEqual(expiredState.lockReason, 'trial_expired');

    // When SuperAdmin extends commitment or extends trial window, moderate is unlocked again
    const commitmentExtendedState = resolveAdminWorkspaceState({
      config: { adminViewMode: 'moderate' },
      tenant: {
        planType: 'free_trial',
        trialEndsAt: pastTrial,
        adminViewMode: 'moderate',
        commitmentExtended: true
      },
      nowMs: now
    });
    assert.strictEqual(commitmentExtendedState.isTrialExpired, false);
    assert.strictEqual(commitmentExtendedState.activeMode, 'moderate');
    assert.strictEqual(commitmentExtendedState.canSwitchMode, true);
  });

  // 3. HTTP API: MERCHANT SWITCHING, FAIL-CLOSED ENTITLEMENTS, CROSS-TENANT & SUPERADMIN LIFECYCLE
  await test('Workspace view API enforces package ceilings, trial expiry, config tampering protection, and SuperAdmin governance', async () => {
    const proTenantId = 'TNT-WS-PRO-001';
    const trialTenantId = 'TNT-WS-TRIAL-002';
    const expiredTenantId = 'TNT-WS-EXP-003';
    const now = Date.now();

    await withRegressionNeon({
      completedTenants: [proTenantId, trialTenantId, expiredTenantId],
      tenants: [
        {
          ...getDefaultTenant(proTenantId, 'pro'),
          id: proTenantId,
          system_uid: proTenantId,
          plan_type: 'pro',
          lifecycle_status: 'ACTIVE',
          onboarding_status: 'COMPLETED',
          trial_ends_at: new Date(now + 30 * 86400 * 1000).toISOString(),
          features: { ...getDefaultTenant(proTenantId, 'pro').features, adminViewMode: 'complete', maxAdminViewMode: 'complete' }
        },
        {
          ...getDefaultTenant(trialTenantId, 'free_trial'),
          id: trialTenantId,
          system_uid: trialTenantId,
          plan_type: 'free_trial',
          lifecycle_status: 'ACTIVE',
          onboarding_status: 'COMPLETED',
          trial_ends_at: new Date(now + 20 * 86400 * 1000).toISOString(),
          features: { ...getDefaultTenant(trialTenantId, 'free_trial').features, adminViewMode: 'basic', maxAdminViewMode: 'moderate' }
        },
        {
          ...getDefaultTenant(expiredTenantId, 'free_trial'),
          id: expiredTenantId,
          system_uid: expiredTenantId,
          plan_type: 'free_trial',
          lifecycle_status: 'ACTIVE',
          onboarding_status: 'COMPLETED',
          trial_ends_at: new Date(now - 5 * 86400 * 1000).toISOString(),
          features: { ...getDefaultTenant(expiredTenantId, 'free_trial').features, adminViewMode: 'moderate', commitmentExtended: false }
        }
      ],
      users: [
        { id: 'USR-SA-WS', email: 'super@csrlmp.lk', role: 'SuperAdmin', tenant_id: 'TNT-SYS-001', is_active: true },
        { id: 'USR-PRO-ADM', email: 'pro@ws.lk', role: 'MerchantAdmin', tenant_id: proTenantId, is_active: true },
        { id: 'USR-TRIAL-ADM', email: 'trial@ws.lk', role: 'MerchantAdmin', tenant_id: trialTenantId, is_active: true },
        { id: 'USR-EXP-ADM', email: 'exp@ws.lk', role: 'MerchantAdmin', tenant_id: expiredTenantId, is_active: true },
        { id: 'USR-CUST-WS', email: 'cust@ws.lk', role: 'Customer', tenant_id: proTenantId, is_active: true }
      ]
    }, async () => {
      tenantStore.clear();
      clearTenantEntitlementCache();
      const app = createApp();

      const proToken = await EdgeAuthService.generateToken({ id: 'USR-PRO-ADM', email: 'pro@ws.lk', role: 'MerchantAdmin', tenantId: proTenantId });
      const trialToken = await EdgeAuthService.generateToken({ id: 'USR-TRIAL-ADM', email: 'trial@ws.lk', role: 'MerchantAdmin', tenantId: trialTenantId });
      const expToken = await EdgeAuthService.generateToken({ id: 'USR-EXP-ADM', email: 'exp@ws.lk', role: 'MerchantAdmin', tenantId: expiredTenantId });
      const custToken = await EdgeAuthService.generateToken({ id: 'USR-CUST-WS', email: 'cust@ws.lk', role: 'Customer', tenantId: proTenantId });
      const superToken = await EdgeAuthService.generateToken({ id: 'USR-SA-WS', email: 'super@csrlmp.lk', role: 'SuperAdmin', tenantId: 'TNT-SYS-001' });

      // A. Pro MerchantAdmin can switch between complete -> basic -> moderate
      const switchBasicRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${proToken}`,
          'x-tenant-id': proTenantId
        },
        body: JSON.stringify({ viewMode: 'basic' })
      });
      assert.strictEqual(switchBasicRes.status, 200);
      const switchBasicJson: any = await switchBasicRes.json();
      assert.strictEqual(switchBasicJson.adminViewMode, 'basic');
      assert.strictEqual(switchBasicJson.workspaceState.activeMode, 'basic');
      assert.strictEqual(switchBasicJson.workspaceState.maxAllowedMode, 'complete');

      // Verify GET /api/v1/tenant/workspace-view reflects persisted basic mode
      const getProWsRes = await app.request('/api/v1/tenant/workspace-view', {
        headers: { 'Authorization': `Bearer ${proToken}`, 'x-tenant-id': proTenantId }
      });
      assert.strictEqual(getProWsRes.status, 200);
      const getProWsJson: any = await getProWsRes.json();
      assert.strictEqual(getProWsJson.workspaceState.activeMode, 'basic');

      // B. Tenant restricted to 'moderate' by Super Admin cannot elevate to 'complete'
      const elevateTrialRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${trialToken}`,
          'x-tenant-id': trialTenantId
        },
        body: JSON.stringify({ viewMode: 'complete' })
      });
      assert.strictEqual(elevateTrialRes.status, 403);
      const elevateTrialJson: any = await elevateTrialRes.json();
      assert.strictEqual(elevateTrialJson.code, 'ADMIN_VIEW_RESTRICTED');

      // Once Super Admin lifts restriction via partial POST /tenant/update, free_trial merchant can toggle all 3 views including Advance ('complete')
      const saUnlockTrialRes = await app.request('/api/v1/tenant/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({
          id: trialTenantId,
          maxAdminViewMode: 'complete',
          adminViewLocked: false
        })
      });
      assert.strictEqual(saUnlockTrialRes.status, 200);
      const saUnlockTrialJson: any = await saUnlockTrialRes.json();
      assert.strictEqual(saUnlockTrialJson.tenant.planType, 'free_trial');
      assert.strictEqual(saUnlockTrialJson.workspaceState.maxAllowedMode, 'complete');

      const trialAdvanceRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${trialToken}`,
          'x-tenant-id': trialTenantId
        },
        body: JSON.stringify({ viewMode: 'complete' })
      });
      assert.strictEqual(trialAdvanceRes.status, 200);
      const trialAdvanceJson: any = await trialAdvanceRes.json();
      assert.strictEqual(trialAdvanceJson.workspaceState.activeMode, 'complete');

      // Re-restrict trialTenantId back to 'moderate' to verify clamping and config tamper protection below
      const saReRestrictRes = await app.request('/api/v1/tenant/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({
          id: trialTenantId,
          maxAdminViewMode: 'moderate',
          adminViewMode: 'basic'
        })
      });
      assert.strictEqual(saReRestrictRes.status, 200);

      // C. Expired trial merchant is forced to 'basic' and cannot switch to 'moderate'
      const getExpWsRes = await app.request('/api/v1/tenant/workspace-view', {
        headers: { 'Authorization': `Bearer ${expToken}`, 'x-tenant-id': expiredTenantId }
      });
      assert.strictEqual(getExpWsRes.status, 200);
      const getExpWsJson: any = await getExpWsRes.json();
      assert.strictEqual(getExpWsJson.workspaceState.isTrialExpired, true);
      assert.strictEqual(getExpWsJson.workspaceState.activeMode, 'basic');

      const switchExpRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${expToken}`,
          'x-tenant-id': expiredTenantId
        },
        body: JSON.stringify({ viewMode: 'moderate' })
      });
      assert.strictEqual(switchExpRes.status, 403);
      const switchExpJson: any = await switchExpRes.json();
      assert.strictEqual(switchExpJson.code, 'TRIAL_EXPIRED_LOCKED');

      // D. Customer and Cross-tenant MerchantAdmin calls are rejected with 403
      const custRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${custToken}`,
          'x-tenant-id': proTenantId
        },
        body: JSON.stringify({ viewMode: 'basic' })
      });
      assert.strictEqual(custRes.status, 403);

      const crossRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${proToken}`,
          'x-tenant-id': trialTenantId
        },
        body: JSON.stringify({ viewMode: 'basic' })
      });
      assert.strictEqual(crossRes.status, 403);

      // E. POST /api/v1/config cannot escalate view mode, tamper adminWorkspacePolicy, or mutate subscription flags
      const configTamperRes = await app.request('/api/v1/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${trialToken}`,
          'x-tenant-id': trialTenantId
        },
        body: JSON.stringify({
          adminViewMode: 'complete',
          enableAuditCsv: false,
          enableAutoTranslation: false,
          adminWorkspacePolicy: {
            packagePlan: 'custom',
            maxAllowedViewMode: 'complete',
            commitmentExtended: true
          }
        })
      });
      assert.strictEqual(configTamperRes.status, 200);
      const configTamperJson: any = await configTamperRes.json();
      assert.strictEqual(configTamperJson.config.adminViewMode, 'basic');
      assert.notStrictEqual(configTamperJson.config.adminWorkspacePolicy?.packagePlan, 'custom');
      assert.notStrictEqual(configTamperJson.config.enableAuditCsv, false);
      assert.notStrictEqual(configTamperJson.config.enableAutoTranslation, false);

      // F. SuperAdmin can downgrade & lock expired trial via lifecycle PATCH, then rescue via +30d trial extension
      const saDowngradeRes = await app.request(`/api/v1/central/vendors/${expiredTenantId}/lifecycle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({ downgradeExpiredTrial: true })
      });
      assert.strictEqual(saDowngradeRes.status, 200);
      const saDowngradeJson: any = await saDowngradeRes.json();
      assert.strictEqual(saDowngradeJson.vendor.adminViewMode, 'basic');
      assert.strictEqual(saDowngradeJson.vendor.maxAdminViewMode, 'basic');
      assert.strictEqual(saDowngradeJson.vendor.adminViewLocked, true);

      // SuperAdmin unlocks and extends trial +30 days
      const saExtendRes = await app.request(`/api/v1/central/vendors/${expiredTenantId}/lifecycle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({
          extendTrialDays: 30,
          adminViewLocked: false,
          maxAdminViewMode: 'moderate',
          adminViewMode: 'moderate'
        })
      });
      assert.strictEqual(saExtendRes.status, 200);
      const saExtendJson: any = await saExtendRes.json();
      assert.strictEqual(saExtendJson.vendor.isTrialExpired, false);
      assert.strictEqual(saExtendJson.vendor.adminViewMode, 'moderate');
      assert.strictEqual(saExtendJson.vendor.adminViewLocked, false);

      // G. SuperAdmin GET /tenant/workspace-view returns tenant record for expired-trial governance rescue
      const saGetWsRes = await app.request(`/api/v1/tenant/workspace-view?tenantId=${proTenantId}`, {
        headers: {
          'Authorization': `Bearer ${superToken}`,
          'x-tenant-id': proTenantId
        }
      });
      assert.strictEqual(saGetWsRes.status, 200);
      const saGetWsJson: any = await saGetWsRes.json();
      assert.ok(saGetWsJson.tenant);
      assert.strictEqual(saGetWsJson.tenant.id, proTenantId);

      // H. SuperAdmin GET /tenant/workspace-policies lists all tenant view policies and rejects non-SuperAdmin callers
      const saPoliciesRes = await app.request('/api/v1/tenant/workspace-policies', {
        headers: { 'Authorization': `Bearer ${superToken}` }
      });
      assert.strictEqual(saPoliciesRes.status, 200);
      const saPoliciesJson: any = await saPoliciesRes.json();
      assert.strictEqual(saPoliciesJson.success, true);
      assert.ok(saPoliciesJson.policies[proTenantId]);
      assert.ok(saPoliciesJson.policies[trialTenantId]);
      assert.ok(saPoliciesJson.policies[expiredTenantId]);

      const merchantPoliciesRes = await app.request('/api/v1/tenant/workspace-policies', {
        headers: { 'Authorization': `Bearer ${proToken}` }
      });
      assert.strictEqual(merchantPoliciesRes.status, 403);

      const custPoliciesRes = await app.request('/api/v1/tenant/workspace-policies', {
        headers: { 'Authorization': `Bearer ${custToken}` }
      });
      assert.strictEqual(custPoliciesRes.status, 403);

      // I. SuperAdmin partial update via POST /tenant/update preserves plan/quotas while restricting and locking Pro tenant view
      const saRestrictProRes = await app.request('/api/v1/tenant/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({
          id: proTenantId,
          maxAdminViewMode: 'moderate',
          adminViewLocked: false
        })
      });
      assert.strictEqual(saRestrictProRes.status, 200);
      const saRestrictProJson: any = await saRestrictProRes.json();
      assert.strictEqual(saRestrictProJson.tenant.planType, 'pro');
      assert.strictEqual(saRestrictProJson.tenant.maxProducts, getDefaultTenant(proTenantId, 'pro').maxProducts);
      assert.strictEqual(saRestrictProJson.workspaceState.maxAllowedMode, 'moderate');

      const proBlockedAdvanceRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${proToken}`,
          'x-tenant-id': proTenantId
        },
        body: JSON.stringify({ viewMode: 'complete' })
      });
      assert.strictEqual(proBlockedAdvanceRes.status, 403);
      const proBlockedAdvanceJson: any = await proBlockedAdvanceRes.json();
      assert.strictEqual(proBlockedAdvanceJson.code, 'ADMIN_VIEW_RESTRICTED');

      const saLockBasicRes = await app.request('/api/v1/tenant/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${superToken}`
        },
        body: JSON.stringify({
          id: proTenantId,
          maxAdminViewMode: 'basic',
          adminViewLocked: true
        })
      });
      assert.strictEqual(saLockBasicRes.status, 200);
      const proBlockedModRes = await app.request('/api/v1/tenant/workspace-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${proToken}`,
          'x-tenant-id': proTenantId
        },
        body: JSON.stringify({ viewMode: 'moderate' })
      });
      assert.strictEqual(proBlockedModRes.status, 403);
      const proBlockedModJson: any = await proBlockedModRes.json();
      assert.strictEqual(proBlockedModJson.code, 'ADMIN_VIEW_MODE_LOCKED');
    });
  });
}
