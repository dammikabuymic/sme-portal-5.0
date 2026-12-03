import { Hono } from 'hono';
import { adaptHandler, getNeonSql, isUseNeon } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { IAMService, memoryUsers } from '../../services/iamService';
import { isProductionEnvironment } from '../../core/environment';
import { rateLimit } from '../../security/rateLimiter';
import {
  checkPortalScopeAccess,
  extractClientIp,
  extractSessionToken,
  shouldUseSecureCookie
} from './authSessionHelpers';

export function registerAuthTokenLifecycleRoutes(router: Hono): void {
  router.post('/change-password', rateLimit({ limit: 10, windowSeconds: 60, keyPrefix: 'rl:pw-change' }), adaptHandler(async (req, res) => {
    try {
      const token = extractSessionToken(req);
      if (!token) {
        return res.status(401).json({ success: false, error: 'Session credentials required via header or cookie.' });
      }

      const reqEnv = req.requestSecrets || req.env;
      const decoded = await EdgeAuthService.verifyToken(token, reqEnv);
      if (!decoded) {
        return res.status(401).json({ success: false, error: 'Invalid or expired session token.' });
      }

      const { currentPassword, newPassword, confirmPassword, portalScope } = req.body || {};
      if (!currentPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({
          success: false,
          error: 'Current password, new password, and confirm password are required.'
        });
      }

      const sql = getNeonSql();
      let userId = decoded.id;
      let effectiveRole = decoded.role;

      if (sql && isUseNeon()) {
        const rows = await sql`
          SELECT id, role FROM users WHERE LOWER(TRIM(email)) = ${decoded.email.toLowerCase().trim()}
          ORDER BY COALESCE(is_active, TRUE) DESC, updated_at DESC NULLS LAST, id ASC
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          userId = rows[0].id;
          effectiveRole = rows[0].role || effectiveRole;
        }
      }

      const requestedScope = String(portalScope || req.headers?.['x-portal-scope'] || '').trim().toLowerCase();
      const scopeCheck = checkPortalScopeAccess(requestedScope, String(effectiveRole || ''));
      if (scopeCheck.allowed === false) {
        return res.status(403).json({
          success: false,
          code: scopeCheck.code,
          error: scopeCheck.error
        });
      }

      if (!userId) {
        return res.status(404).json({ success: false, error: 'User account not found.' });
      }

      const result = await IAMService.changePassword(
        userId,
        String(currentPassword),
        String(newPassword),
        String(confirmPassword),
        reqEnv
      );

      if (!result.success) {
        if (result.error && result.error.toLowerCase().includes('locked')) {
          EdgeAuthService.invalidateToken(token);
          const isProdLock = isProductionEnvironment(reqEnv);
          const secureFlagLock = shouldUseSecureCookie(req, isProdLock) ? '; Secure' : '';
          res.setHeader('Set-Cookie', `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlagLock}`);
          return res.status(423).json({ success: false, code: 'ACCOUNT_LOCKED', error: result.error });
        }
        return res.status(400).json({ success: false, error: result.error });
      }

      EdgeAuthService.invalidateToken(token);

      const isProd = isProductionEnvironment(reqEnv);
      if (result.token) {
        EdgeAuthService.recordTokenActivity(result.token);
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);
      }

      return res.json({
        success: true,
        token: result.token,
        user: result.user,
        message: result.message || 'Password changed successfully.'
      });
    } catch (err: any) {
      console.error('[AuthRouter] Change password error:', err.message);
      return res.status(500).json({ success: false, error: 'Failed to change password.' });
    }
  }));

  router.post('/refresh', adaptHandler(async (req, res) => {
    try {
      const token = extractSessionToken(req);
      if (!token) {
        return res.status(401).json({ success: false, error: 'Session credentials required via header or cookie.' });
      }

      const reqEnv = req.requestSecrets || req.env;
      const isProd = isProductionEnvironment(reqEnv);
      const timeoutMinutes = await IAMService.getSessionTimeoutMinutes();

      if (EdgeAuthService.isTokenExpiredByIdle(token, timeoutMinutes)) {
        EdgeAuthService.invalidateToken(token);
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`);
        return res.status(401).json({
          success: false,
          code: 'SESSION_EXPIRED',
          error: 'Session expired due to idle inactivity. Please log in again.'
        });
      }

      const decoded = await EdgeAuthService.verifyToken(token, reqEnv);
      if (!decoded) {
        return res.status(401).json({ success: false, error: 'Session expired. Please log in again.' });
      }

      const sql = getNeonSql();
      let dbUser: any = null;
      if (sql && isUseNeon()) {
        const rows = await sql`
          SELECT id, email, name, role, tenant_id, is_active, locked_until, must_change_password FROM users 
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

      if (dbUser && (dbUser.is_active === false || (dbUser.locked_until && new Date(dbUser.locked_until) > new Date()))) {
        return res.status(403).json({ success: false, error: 'Account is locked or deactivated.' });
      }

      const mustChange = dbUser ? Boolean(dbUser.must_change_password) : Boolean(decoded.mustChangePassword);
      if (mustChange) {
        return res.status(403).json({
          success: false,
          code: 'MUST_CHANGE_PASSWORD',
          error: 'Forbidden: Password change is required before refreshing session.'
        });
      }

      const effectiveRole = dbUser ? dbUser.role : decoded.role;
      const portalScope = String(req.body?.portalScope || req.query?.portalScope || req.headers?.['x-portal-scope'] || '').trim().toLowerCase();
      const scopeCheck = checkPortalScopeAccess(portalScope, String(effectiveRole || ''));
      if (scopeCheck.allowed === false) {
        return res.status(403).json({
          success: false,
          code: scopeCheck.code,
          error: scopeCheck.error
        });
      }

      const freshToken = await EdgeAuthService.generateToken({
        id: dbUser ? dbUser.id : decoded.id,
        email: dbUser ? dbUser.email : decoded.email,
        name: dbUser ? dbUser.name : decoded.name,
        role: effectiveRole,
        tenantId: dbUser ? dbUser.tenant_id : decoded.tenantId,
        mustChangePassword: false
      }, reqEnv);

      const refreshPolicy = await IAMService.getSecurityPolicy().catch(() => null);
      EdgeAuthService.registerUserSession(
        String(dbUser ? dbUser.email : decoded.email),
        freshToken,
        {
          clientIp: extractClientIp(req),
          restrictConcurrentSessions: refreshPolicy?.restrictConcurrentSessions,
          maxConcurrentSessions: refreshPolicy?.maxConcurrentSessions,
          enforceIpBinding: refreshPolicy?.enforceIpBinding,
        }
      );
      EdgeAuthService.invalidateToken(token);

      const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
      res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(freshToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);

      return res.json({
        success: true,
        token: freshToken,
        user: {
          id: dbUser ? dbUser.id : decoded.id,
          email: dbUser ? dbUser.email : decoded.email,
          name: dbUser ? dbUser.name : decoded.name,
          role: effectiveRole,
          tenantId: dbUser ? dbUser.tenant_id : decoded.tenantId,
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to refresh token: ' + err.message });
    }
  }));

  router.post('/verify-password', rateLimit({ limit: 10, windowSeconds: 60, keyPrefix: 'rl:verify-pw' }), adaptHandler(async (req, res) => {
    try {
      const token = extractSessionToken(req);
      if (!token) {
        return res.status(401).json({ success: false, error: 'Session credentials required via header or cookie.' });
      }

      const reqEnv = req.requestSecrets || req.env;
      const decoded = await EdgeAuthService.verifyToken(token, reqEnv);
      if (!decoded) {
        return res.status(401).json({ success: false, error: 'Session expired. Please log in again.' });
      }

      const { password } = req.body || {};
      if (!password) {
        return res.status(400).json({ success: false, error: 'Password is required.' });
      }

      const authRes = await IAMService.authenticateUser(decoded.email, String(password), reqEnv);
      if (!authRes.success) {
        if (authRes.error && authRes.error.toLowerCase().includes('locked')) {
          EdgeAuthService.invalidateToken(token);
          const isProdLock = isProductionEnvironment(reqEnv);
          const secureFlagLock = shouldUseSecureCookie(req, isProdLock) ? '; Secure' : '';
          res.setHeader('Set-Cookie', `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlagLock}`);
          return res.status(423).json({ success: false, code: 'ACCOUNT_LOCKED', error: authRes.error });
        }
        return res.status(401).json({ success: false, error: authRes.error || 'Incorrect password. Unlock failed.' });
      }

      return res.json({ success: true, message: 'Password verified successfully.' });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Verification failed: ' + err.message });
    }
  }));

  router.post('/logout', adaptHandler(async (req, res) => {
    try {
      const token = extractSessionToken(req);

      const reqEnv = req.requestSecrets || req.env;
      let email = 'Unknown';
      if (token) {
        const decoded = await EdgeAuthService.verifyToken(token, reqEnv);
        if (decoded?.email) email = decoded.email;
        EdgeAuthService.invalidateToken(token);
      }

      const reason = req.body?.reason || 'user_action';
      console.log(`[IAM] User logged out: ${email}, reason: ${reason}`);

      const isProd = isProductionEnvironment(reqEnv);
      const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
      res.setHeader('Set-Cookie', `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`);

      return res.json({ success: true, message: 'Logged out successfully.' });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Logout failed: ' + err.message });
    }
  }));
}
