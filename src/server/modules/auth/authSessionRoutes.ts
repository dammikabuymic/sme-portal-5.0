import { Hono } from 'hono';
import { adaptHandler, getNeonSql, isUseNeon } from '../../kernel';
import { EdgeAuthService, BACK_OFFICE_AUTH_ROLES } from '../../../services/authService';
import { IAMService, memoryUsers } from '../../services/iamService';
import { isProductionEnvironment } from '../../core/environment';
import { registerAuthForgotRoutes } from './authForgotRoutes';
import { rateLimit, checkDistributedRateLimit } from '../../security/rateLimiter';
import {
  extractClientIp,
  extractSessionToken,
  shouldUseSecureCookie,
  checkPortalScopeAccess
} from './authSessionHelpers';
import { registerAuthPolicyRoutes } from './authPolicyRoutes';
import { registerAuthTokenLifecycleRoutes } from './authTokenLifecycleRoutes';

export { registerAuthForgotRoutes, extractSessionToken, checkPortalScopeAccess };

export function registerAuthSessionRoutes(router: Hono): void {
  router.post('/login', rateLimit({ limit: 15, windowSeconds: 60, keyPrefix: 'rl:login' }), adaptHandler(async (req, res) => {
    try {
      const { email, password, portalScope } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({ success: false, error: 'Email and password are required.' });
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

      const reqEnv = req.requestSecrets || req.env;
      const result = await IAMService.authenticateUser(String(email), String(password), reqEnv);
      if (!result.success) {
        return res.status(401).json({ success: false, error: result.error || 'Invalid credentials.' });
      }

      const role = result.user?.role;
      const scope = String(portalScope || '').trim().toLowerCase();
      if (scope === 'customer' && role !== 'Customer') {
        if (result.token) EdgeAuthService.invalidateToken(result.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Customer accounts only.'
        });
      }
      if (scope === 'admin' && (!role || !BACK_OFFICE_AUTH_ROLES.has(role))) {
        if (result.token) EdgeAuthService.invalidateToken(result.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Merchant Administrator or Store Staff accounts only.'
        });
      }
      if (scope === 'superadmin' && role !== 'SuperAdmin') {
        if (result.token) EdgeAuthService.invalidateToken(result.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Platform Super Admin accounts only.'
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
        EdgeAuthService.registerUserSession(String(result.user?.email || normEmail), result.token, {
          clientIp: extractClientIp(req),
          restrictConcurrentSessions: secPolicy.restrictConcurrentSessions,
          maxConcurrentSessions: secPolicy.maxConcurrentSessions,
          enforceIpBinding: secPolicy.enforceIpBinding
        });
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);
      }

      return res.json({
        success: true,
        token: result.token,
        user: result.user
      });
    } catch (err: any) {
      console.error('[AuthRouter] Login error:', err.message);
      return res.status(500).json({ success: false, error: 'Authentication failed.' });
    }
  }));

  router.get('/me', adaptHandler(async (req, res) => {
    try {
      const token = extractSessionToken(req);

      if (!token) {
        return res.status(401).json({ success: false, error: 'Missing or invalid session credentials.' });
      }

      const secPolicy = await IAMService.getSecurityPolicy().catch(() => ({
        sessionTimeoutMinutes: 30,
        restrictConcurrentSessions: false,
        maxConcurrentSessions: 2,
        enforceIpBinding: false,
        maxFailedLoginAttempts: 5
      }));
      const timeoutMinutes = secPolicy.sessionTimeoutMinutes;
      const reqEnv = req.requestSecrets || req.env;
      const isProd = isProductionEnvironment(reqEnv);

      if (EdgeAuthService.isTokenExpiredByIdle(token, timeoutMinutes)) {
        EdgeAuthService.invalidateToken(token);
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`);
        return res.status(401).json({
          success: false,
          code: 'SESSION_EXPIRED',
          error: 'Unauthorized: Session has expired due to idle inactivity.'
        });
      }

      if (!EdgeAuthService.isClientIpValidForToken(token, extractClientIp(req), secPolicy.enforceIpBinding)) {
        EdgeAuthService.invalidateToken(token);
        return res.status(401).json({
          success: false,
          code: 'SESSION_IP_MISMATCH',
          error: 'Unauthorized: Session terminated due to client IP binding policy mismatch.'
        });
      }

      const decoded = await EdgeAuthService.verifyToken(token, reqEnv);
      if (!decoded) {
        return res.status(401).json({ success: false, error: 'Invalid or expired session.' });
      }

      EdgeAuthService.recordTokenActivity(token);

      const sql = getNeonSql();

      if (isProd && !sql) {
        return res.status(503).json({
          success: false,
          error: 'DATABASE_UNAVAILABLE',
          message: 'Authoritative database connection required for session verification in production.'
        });
      }

      let dbUser: any = null;

      if (sql && isUseNeon()) {
        const rows = await sql`
          SELECT id, tenant_id, email, name, role, must_change_password, 
                 password_changed_at, password_expires_at, is_active
          FROM users
          WHERE LOWER(TRIM(email)) = ${decoded.email.toLowerCase().trim()}
          ORDER BY COALESCE(is_active, TRUE) DESC, updated_at DESC NULLS LAST, id ASC
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          dbUser = rows[0];
        }
      } else if (!isProd && !isUseNeon()) {
        dbUser = memoryUsers.get(decoded.email.toLowerCase().trim()) || null;
      }

      if (sql && isUseNeon() && !dbUser) {
        return res.status(401).json({ success: false, error: 'User record not found.' });
      }

      if (dbUser && dbUser.is_active === false) {
        return res.status(403).json({ success: false, error: 'Account is deactivated.' });
      }

      let expiryWarning: string | undefined = undefined;
      let expiresInDays: number | undefined = undefined;
      let passwordExpired = false;

      const policyDays = await IAMService.getPasswordExpiryDays();
      const changedAt = dbUser?.password_changed_at ? new Date(dbUser.password_changed_at) : null;
      const expiresAt = dbUser?.password_expires_at
        ? new Date(dbUser.password_expires_at)
        : (changedAt && policyDays > 0 ? new Date(changedAt.getTime() + policyDays * 86400 * 1000) : null);

      if (expiresAt) {
        const diffMs = expiresAt.getTime() - Date.now();
        const diffDays = Math.ceil(diffMs / (86400 * 1000));
        if (diffMs <= 0) {
          passwordExpired = true;
          expiryWarning = `Security Notice: Your password has expired (3-month policy). Please update your password.`;
        } else if (diffDays <= 14) {
          expiresInDays = diffDays;
          expiryWarning = `Security Notice: Your password expires in ${diffDays} day(s) under the 3-month policy. Please update it soon.`;
        }
      }

      const effectiveRole = dbUser ? dbUser.role : decoded.role;
      const portalScope = String(req.query?.portalScope || req.headers?.['x-portal-scope'] || '').trim().toLowerCase();
      const scopeCheck = checkPortalScopeAccess(portalScope, String(effectiveRole || ''));
      if (scopeCheck.allowed === false) {
        return res.status(403).json({
          success: false,
          code: scopeCheck.code,
          error: scopeCheck.error
        });
      }

      return res.json({
        success: true,
        user: {
          id: dbUser ? dbUser.id : decoded.id || 'usr-active',
          email: dbUser ? dbUser.email : decoded.email,
          name: dbUser ? dbUser.name : decoded.name || 'Authenticated User',
          role: effectiveRole,
          tenantId: dbUser ? dbUser.tenant_id : decoded.tenantId,
          mustChangePassword: dbUser ? Boolean(dbUser.must_change_password) || passwordExpired : (decoded.mustChangePassword || passwordExpired),
          passwordExpired,
          expiryWarning,
          expiresInDays
        }
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to verify session.' });
    }
  }));

  registerAuthPolicyRoutes(router);
  registerAuthTokenLifecycleRoutes(router);
  registerAuthForgotRoutes(router);
}
