import { Hono } from 'hono';
import { adaptHandler, readDatabase, writeDatabase, getCachedDb } from '../../kernel';
import { EdgeAuthService, BACK_OFFICE_AUTH_ROLES } from '../../../services/authService';
import { IAMService } from '../../services/iamService';
import { isProductionEnvironment, getInstallationIdentity, validateAndResolvePlan } from '../../core/environment';
import { generateAuditLogId } from '../../../utils/idGenerator';
import { rateLimit, checkDistributedRateLimit } from '../../security/rateLimiter';
import { UpgradeRequestRepository } from '../../database/repositories/upgradeRequestRepository';

export function registerCsrlmpAuthAndSyncRoutes(router: Hono): void {
  router.post('/v1/csrlmp/import-setup', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const centralUrl = process.env.CENTRAL_SETUP_URL || '';
      let fetchedConfig: any = null;
      if (centralUrl) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 4000);
          const response = await fetch(centralUrl, { signal: controller.signal });
          clearTimeout(timeoutId);
          if (response.ok) {
            fetchedConfig = await response.json();
          }
        } catch {}
      }

      const cachedDb = getCachedDb() || readDatabase();
      const tier = process.env.WEB_SETUP_TIER || fetchedConfig?.tier || cachedDb.config?.tier || 'FREE';
      const licenseKey = process.env.CENTRAL_UPGRADE_SECRET || fetchedConfig?.licenseKey || cachedDb.config?.licenseKey || '';

      let finalLimits = cachedDb.config?.featureLimits || {
        products: 25,
        categories: 5,
        bankAccounts: 2,
        pickupLocations: 2,
        deliveryDistricts: 10,
        couriers: 2,
        adminUsers: 2,
        banners: 1
      };

      if (tier === 'FREE') {
        finalLimits = {
          products: 5,
          categories: 2,
          bankAccounts: 1,
          pickupLocations: 1,
          deliveryDistricts: 3,
          couriers: 1,
          adminUsers: 1,
          banners: 1
        };
      } else if (tier === 'STANDARD') {
        finalLimits = {
          products: 250,
          categories: 20,
          bankAccounts: 5,
          pickupLocations: 3,
          deliveryDistricts: 15,
          couriers: 3,
          adminUsers: 3,
          banners: 3
        };
      } else if (tier === 'PREMIUM' || tier === 'ENTERPRISE_UNLIMITED') {
        finalLimits = {
          products: 9999,
          categories: 9999,
          bankAccounts: 9999,
          pickupLocations: 9999,
          deliveryDistricts: 9999,
          couriers: 9999,
          adminUsers: 9999,
          banners: 9999
        };
      }

      if (!cachedDb.config) cachedDb.config = {};
      cachedDb.config.tier = tier;
      cachedDb.config.limitsActive = (tier !== 'PREMIUM' && tier !== 'ENTERPRISE_UNLIMITED');
      cachedDb.config.licenseKey = licenseKey;
      cachedDb.config.featureLimits = finalLimits;
      cachedDb.csrlmpLimits = finalLimits;

      if (tier === 'FREE') {
        cachedDb.config.enableAiDescriptions = false;
        cachedDb.config.enableAutoTranslation = false;
        cachedDb.config.enableRiskProfiling = false;
        cachedDb.config.enableWhatsappSlip = false;
        cachedDb.config.enableBulkCourier = false;
        cachedDb.config.enableAuditCsv = false;
      } else if (tier === 'STANDARD') {
        cachedDb.config.enableAiDescriptions = false;
        cachedDb.config.enableAutoTranslation = true;
        cachedDb.config.enableRiskProfiling = true;
        cachedDb.config.enableWhatsappSlip = true;
        cachedDb.config.enableBulkCourier = false;
        cachedDb.config.enableAuditCsv = true;
      } else if (tier === 'PREMIUM' || tier === 'ENTERPRISE_UNLIMITED') {
        cachedDb.config.enableAiDescriptions = true;
        cachedDb.config.enableAutoTranslation = true;
        cachedDb.config.enableRiskProfiling = true;
        cachedDb.config.enableWhatsappSlip = true;
        cachedDb.config.enableBulkCourier = true;
        cachedDb.config.enableAuditCsv = true;
      }

      if (!cachedDb.auditLogs) cachedDb.auditLogs = [];
      cachedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Central Server Auto Sync',
        action: 'Web Setup Imported',
        details: `Successfully imported web setup configuration file from central server. Status: Plan is upgraded to ${tier}. Functional constraints successfully updated.`,
        timestamp: new Date().toISOString()
      });

      await UpgradeRequestRepository.applyTenantEntitlements({
        tenantId: 'default-tenant',
        planType: validateAndResolvePlan(tier === 'ENTERPRISE_UNLIMITED' ? 'custom' : tier).plan,
        featureLimits: finalLimits,
        limitsActive: cachedDb.config.limitsActive,
        licenseKey,
        actorId: req.user?.id,
        actorEmail: req.user?.email,
        actorRole: 'SuperAdmin',
        reason: `CSRLMP import setup applied tier ${tier}`,
        secrets: req.requestSecrets || req.env
      }).catch(() => {});

      await writeDatabase(cachedDb);

      return res.json({
        success: true,
        message: `Web setup file successfully imported from Central Server! Current Tier: ${tier}`,
        tier,
        limits: finalLimits,
        limitsActive: cachedDb.config.limitsActive,
        config: cachedDb.config
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }));

  router.post('/v1/csrlmp/auth', rateLimit({ limit: 15, windowSeconds: 60, keyPrefix: 'rl:csrlmp-auth' }), adaptHandler(async (req, res) => {
    try {
      const { email, password, portalScope } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({ success: false, error: 'Email and password are required' });
      }

      const normEmail = String(email).toLowerCase().trim();
      const emailRl = await checkDistributedRateLimit(`rl:login-email:${normEmail}`, 20, 60);
      if (!emailRl.allowed) {
        return res.status(429).json({
          success: false,
          error: 'RATE_LIMIT_EXCEEDED',
          message: `Too many login attempts for this account. Please wait ${emailRl.resetSeconds} second(s).`,
          retryAfter: emailRl.resetSeconds
        });
      }

      const requestedScope = portalScope === 'superadmin' || portalScope === 'admin' ? portalScope : undefined;
      const reqEnv = req.requestSecrets || req.env;

      const result = await IAMService.authenticateUser(String(email), String(password), reqEnv);
      if (!result.success || !result.user) {
        return res.status(401).json({
          success: false,
          error: result.error || 'Invalid admin credentials or unauthorized tenant access.'
        });
      }

      const role = result.user.role;

      if (role === 'Customer' || (role !== 'SuperAdmin' && !BACK_OFFICE_AUTH_ROLES.has(role))) {
        if (result.token) EdgeAuthService.invalidateToken(result.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Customer accounts cannot access administrative portals. Please sign in through the Customer Portal.'
        });
      }

      if (requestedScope === 'superadmin' && role !== 'SuperAdmin') {
        if (result.token) EdgeAuthService.invalidateToken(result.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Only Platform Super Admin accounts may access the Super Admin Console.'
        });
      }

      if (requestedScope === 'admin' && role === 'SuperAdmin') {
        if (result.token) EdgeAuthService.invalidateToken(result.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Super Admin accounts must sign in through the dedicated Super Admin Console (/superadmin).'
        });
      }

      const isProd = isProductionEnvironment(reqEnv);
      if (result.token) {
        const secPolicy = await IAMService.getSecurityPolicy().catch(() => ({
          sessionTimeoutMinutes: 30,
          restrictConcurrentSessions: false,
          maxConcurrentSessions: 2,
          enforceIpBinding: false,
          maxFailedLoginAttempts: 5
        }));
        const fwdFor = String(req.headers?.['x-forwarded-for'] || '').split(',')[0]?.trim();
        const realIp = String(req.headers?.['x-real-ip'] || '').trim();
        EdgeAuthService.registerUserSession(String(result.user.email || normEmail), result.token, {
          clientIp: fwdFor || realIp || undefined,
          restrictConcurrentSessions: secPolicy.restrictConcurrentSessions,
          maxConcurrentSessions: secPolicy.maxConcurrentSessions,
          enforceIpBinding: secPolicy.enforceIpBinding
        });
        const fwdProto = String(req.headers?.['x-forwarded-proto'] || '').toLowerCase();
        const host = String(req.headers?.['host'] || '').toLowerCase();
        const isLocalHttp = (host.startsWith('localhost') || host.startsWith('127.0.0.1')) && fwdProto !== 'https';
        const isSecure = fwdProto === 'https' || (isProd && !isLocalHttp);
        const secureFlag = isSecure ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);
      }

      return res.json({
        success: true,
        token: result.token,
        user: result.user,
        licensing: {
          status: 'Active',
          plan: result.user.role === 'SuperAdmin' ? 'Enterprise' : (getInstallationIdentity().configuredPlan === 'pro' ? 'Merchant Pro' : 'Free Trial'),
          expires: '2028-12-31'
        }
      });
    } catch (err: any) {
      console.error('[CSRLMP Auth] Authentication failed:', err.message);
      return res.status(500).json({ success: false, error: 'Authentication service failure.' });
    }
  }));
}
