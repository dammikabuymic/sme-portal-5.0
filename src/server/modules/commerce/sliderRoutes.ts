import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { ConfigurationRepository } from '../../database/repositories/configurationRepository';
import { updateFeatureFlagInDb } from '../registry/featureFlags';
import { getIndustryFooterDefaults } from '../../../utils/industry/industryFooterDefaults';
import { generateSlideId, resolveCanonicalTenantId } from '../../../utils/idGenerator';
import {
  tenantContextMiddleware,
  requireOnboardingCompleted,
  resolveStrictCallerTenant,
  resolveTenantOnboardingState,
  rejectSuperAdminBusinessOp
} from '../../middleware/tenantGuard';

function resolveAdaptedSliderTenant(req: any) {
  return resolveStrictCallerTenant({
    user: req.user,
    headerTenant: req.headers?.['x-tenant-id'] as string | undefined,
    queryTenant: req.query?.tenantId as string | undefined,
    bodyTenant: req.body?.tenantId as string | undefined
  });
}

export function registerSliderRoutes(router: Hono) {
  /**
   * Public/Storefront: Get slider entitlement status & active slides
   */
  router.get('/slider/status', adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId, isSuperAdmin } = resolveAdaptedSliderTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);

      if (!isSuperAdmin) {
        const onboardingResolution = await resolveTenantOnboardingState(tenantId);
        if (onboardingResolution.unavailable) {
          return res.status(503).json({
            success: false,
            code: 'ONBOARDING_STATUS_UNAVAILABLE',
            error: 'ONBOARDING_STATUS_UNAVAILABLE',
            reason: onboardingResolution.reason,
            message: onboardingResolution.message
          });
        }
        if (!onboardingResolution.completed) {
          return res.json({
            success: true,
            storefrontSetupRequired: true,
            onboardingStatus: onboardingResolution.status || 'PENDING_SETUP',
            featureKey: 'hero_slider',
            enabled: false,
            entitlementStatus: 'none',
            isEntitled: false,
            trialStartedAt: null,
            trialEndsAt: null,
            daysRemaining: 0,
            upgradeRequested: false,
            slides: [],
            history: []
          });
        }
      }

      const config = await ConfigurationRepository.getConfig(tenantId);
      const status = config.heroSliderEntitlementStatus || 'none';
      const trialStartedAt = config.heroSliderTrialStartedAt || null;
      const trialEndsAt = config.heroSliderTrialEndsAt || null;

      let isExpired = false;
      let daysRemaining = 0;

      if (trialEndsAt) {
        const diffMs = new Date(trialEndsAt).getTime() - Date.now();
        daysRemaining = Math.max(0, Math.ceil(diffMs / (86400 * 1000)));
        isExpired = diffMs <= 0;
      }

      const isEntitled = status === 'active' && !isExpired;

      return res.json({
        success: true,
        featureKey: 'hero_slider',
        enabled: Boolean(config.heroSliderEnabled && isEntitled),
        entitlementStatus: isExpired ? 'expired' : status,
        isEntitled,
        trialStartedAt,
        trialEndsAt,
        daysRemaining,
        upgradeRequested: Boolean(config.heroSliderUpgradeRequested),
        slides: (config.heroSlides || []).filter((s: any) => s.enabled !== false),
        history: config.heroSliderHistory || []
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'SLIDER_STATUS_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  /**
   * Merchant Admin: Request slider feature upgrade / trial activation
   */
  router.post('/slider/request-upgrade', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant slider operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId } = resolveAdaptedSliderTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      const config = await ConfigurationRepository.getConfig(tenantId);
      const history = Array.isArray(config.heroSliderHistory) ? [...config.heroSliderHistory] : [];
      const now = new Date().toISOString();

      history.unshift({
        event: 'UPGRADE_REQUESTED',
        timestamp: now,
        user: (req as any).user?.email || 'MerchantAdmin',
        details: 'Merchant requested 3-month trial activation for multi-slide hero carousel.'
      });

      await ConfigurationRepository.updateConfig({
        heroSliderUpgradeRequested: true,
        heroSliderEntitlementStatus: 'pending',
        heroSliderHistory: history
      }, tenantId);

      return res.json({
        success: true,
        message: 'Hero slider activation request submitted. Super Admin approval is required.',
        status: 'pending',
        upgradeRequested: true
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'UPGRADE_REQUEST_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));

  /**
   * Super Admin: Approve and activate 3-month trial
   */
  router.post('/slider/approve', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId } = resolveAdaptedSliderTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      const config = await ConfigurationRepository.getConfig(tenantId);
      const history = Array.isArray(config.heroSliderHistory) ? [...config.heroSliderHistory] : [];
      const userEmail = (req as any).user?.email || 'SuperAdmin';
      const now = new Date();
      // Exactly 3 months (90 days) trial duration starting from the approval moment
      const trialEnds = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

      history.unshift({
        event: 'TRIAL_APPROVED_AND_ACTIVATED',
        timestamp: now.toISOString(),
        user: userEmail,
        details: `Super Admin approved 3-month free trial expiring on ${trialEnds.toISOString().split('T')[0]}.`
      });

      // Industry-matched sample slides if none exist yet
      const defaultSlides = (config.heroSlides && config.heroSlides.length > 0)
        ? config.heroSlides
        : getIndustryFooterDefaults(config.industry, config.title, config.trustPillars).heroSlides;

      await ConfigurationRepository.updateConfig({
        heroSliderEnabled: true,
        heroSliderEntitlementStatus: 'active',
        heroSliderUpgradeRequested: false,
        heroSliderTrialStartedAt: now.toISOString(),
        heroSliderTrialEndsAt: trialEnds.toISOString(),
        heroSliderApprovedBy: userEmail,
        heroSliderApprovedAt: now.toISOString(),
        heroSliderHistory: history,
        heroSlides: defaultSlides
      }, tenantId, { bypassOnboardingForSystemOp: true });

      // Enable in feature flags
      try {
        const { getNeonSql } = await import('../../kernel');
        await updateFeatureFlagInDb(getNeonSql(), 'hero_slider', true, userEmail);
      } catch {}

      return res.json({
        success: true,
        message: '3-Month Hero Slider trial approved and activated successfully!',
        trialStartedAt: now.toISOString(),
        trialEndsAt: trialEnds.toISOString(),
        daysRemaining: 90
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'APPROVE_FAILED', message: err.message });
    }
  }));

  /**
   * Super Admin: Revoke or expire slider entitlement
   */
  router.post('/slider/revoke', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId } = resolveAdaptedSliderTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      const config = await ConfigurationRepository.getConfig(tenantId);
      const history = Array.isArray(config.heroSliderHistory) ? [...config.heroSliderHistory] : [];
      const userEmail = (req as any).user?.email || 'SuperAdmin';
      const now = new Date().toISOString();

      history.unshift({
        event: 'ENTITLEMENT_REVOKED',
        timestamp: now,
        user: userEmail,
        details: 'Hero slider feature entitlement revoked by Super Admin.'
      });

      await ConfigurationRepository.updateConfig({
        heroSliderEnabled: false,
        heroSliderEntitlementStatus: 'expired',
        heroSliderHistory: history
      }, tenantId, { bypassOnboardingForSystemOp: true });

      try {
        const { getNeonSql } = await import('../../kernel');
        await updateFeatureFlagInDb(getNeonSql(), 'hero_slider', false, userEmail);
      } catch {}

      return res.json({
        success: true,
        message: 'Hero slider feature revoked successfully.'
      });
    } catch (err: any) {
      return res.status(500).json({ error: 'REVOKE_FAILED', message: err.message });
    }
  }));

  /**
   * Merchant Admin: Save ordered slides (only if currently entitled)
   */
  router.post('/slider/slides', EdgeAuthService.middleware('MerchantAdmin'), rejectSuperAdminBusinessOp('SuperAdmin cannot perform merchant slider operations.'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const { tenantId: rawTenantId } = resolveAdaptedSliderTenant(req);
      const tenantId = resolveCanonicalTenantId(rawTenantId);
      const { slides } = req.body || {};
      if (!Array.isArray(slides)) {
        return res.status(400).json({ error: 'INVALID_SLIDES', message: 'slides must be an array of slide objects.' });
      }

      const config = await ConfigurationRepository.getConfig(tenantId);
      const status = config.heroSliderEntitlementStatus;
      const trialEndsAt = config.heroSliderTrialEndsAt;

      const isExpired = trialEndsAt ? new Date(trialEndsAt).getTime() <= Date.now() : true;
      if (status !== 'active' || isExpired) {
        return res.status(403).json({
          error: 'FEATURE_NOT_ENTITLED',
          message: 'Hero Slider feature is not actively entitled on this installation. Request an upgrade trial from Super Admin.'
        });
      }

      // Validate slides format and ensure ordering
      const cleanedSlides = slides.map((slide: any, index: number) => ({
        id: slide.id || generateSlideId(),
        title: slide.title || { en: '' },
        subtitle: slide.subtitle || { en: '' },
        bgImage: slide.bgImage || '',
        ctaText: slide.ctaText || { en: 'View Store' },
        ctaLink: slide.ctaLink || '#catalog',
        order: typeof slide.order === 'number' ? slide.order : index,
        enabled: slide.enabled !== false
      })).sort((a: any, b: any) => a.order - b.order);

      await ConfigurationRepository.updateConfig({
        heroSlides: cleanedSlides,
        heroSliderEnabled: true
      }, tenantId);

      return res.json({
        success: true,
        message: 'Hero slides updated and persisted successfully!',
        slides: cleanedSlides
      });
    } catch (err: any) {
      const status = err.statusCode || err.status || 500;
      const code = err.code || 'SAVE_SLIDES_FAILED';
      return res.status(status).json({ success: false, code, error: code, message: err.message });
    }
  }));
}

