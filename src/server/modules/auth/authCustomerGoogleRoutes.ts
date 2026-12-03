import { Hono } from 'hono';
import { adaptHandler, getNeonSql, isUseNeon } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { IAMService, memoryUsers } from '../../services/iamService';
import { isProductionEnvironment } from '../../core/environment';
import { rateLimit } from '../../security/rateLimiter';
import { shouldUseSecureCookie } from './authCustomerAccountRoutes';

export function registerAuthCustomerGoogleRoutes(router: Hono): void {
  const loginLimiter = rateLimit({ limit: 15, windowSeconds: 60, keyPrefix: 'rl:login' });

  router.post('/customer/google', loginLimiter, adaptHandler(async (req, res) => {
    try {
      const { idToken } = req.body || {};
      if (!idToken || typeof idToken !== 'string') {
        return res.status(400).json({ success: false, error: 'Google ID token is required.' });
      }

      const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
      const payload = await googleRes.json();

      if (!googleRes.ok || !payload.email || !payload.sub) {
        return res.status(401).json({ success: false, error: 'Invalid or expired Google ID token.' });
      }

      const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
      if (!payload.iss || !validIssuers.includes(payload.iss)) {
        return res.status(401).json({ success: false, error: 'Invalid Google token issuer.' });
      }

      if (payload.exp && Number(payload.exp) * 1000 < Date.now()) {
        return res.status(401).json({ success: false, error: 'Expired Google ID token.' });
      }

      const expectedClientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
      if (expectedClientId && payload.aud && payload.aud !== expectedClientId) {
        return res.status(401).json({ success: false, error: 'Google token audience mismatch.' });
      }

      const email = payload.email.toLowerCase().trim();
      const name = payload.name || email.split('@')[0];
      const firstName = payload.given_name || name.split(' ')[0];
      const surname = payload.family_name || (name.includes(' ') ? name.split(' ').slice(1).join(' ') : '');

      const reqEnv = req.requestSecrets || req.env;
      const sql = getNeonSql();
      const isProd = isProductionEnvironment(reqEnv);
      let existingUser: any = null;

      if (sql && isUseNeon()) {
        const rows = await sql`
          SELECT id, tenant_id, email, name, role, must_change_password,
                 password_changed_at, password_expires_at, locked_until, is_active
          FROM users
          WHERE LOWER(TRIM(email)) = ${email}
          LIMIT 1;
        `;
        if (rows && rows.length > 0) {
          existingUser = rows[0];
        }
      } else if (!isProd && !isUseNeon()) {
        existingUser = memoryUsers.get(email) || null;
      }

      let authResult: { success: boolean; token?: string; user?: any; error?: string };
      if (existingUser) {
        if (existingUser.is_active === false) {
          return res.status(403).json({ success: false, error: 'Account is deactivated. Please contact support.' });
        }
        if (existingUser.locked_until && new Date(existingUser.locked_until).getTime() > Date.now()) {
          return res.status(403).json({ success: false, error: 'Account is temporarily locked. Please contact an administrator or wait for the lockout window to expire.' });
        }
        if (existingUser.role !== 'Customer') {
          return res.status(403).json({
            success: false,
            code: 'FORBIDDEN_ROLE_MISMATCH',
            error: 'Access Restricted: Administrative accounts cannot sign in through Customer Google Sign-In.'
          });
        }
        if (sql && isUseNeon()) {
          await sql`UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ${existingUser.id};`.catch(() => {});
        }
        const expiryDays = await IAMService.getPasswordExpiryDays();
        const changedAt = existingUser.password_changed_at ? new Date(existingUser.password_changed_at) : null;
        const expiresAt = existingUser.password_expires_at
          ? new Date(existingUser.password_expires_at)
          : (expiryDays > 0 && changedAt ? new Date(changedAt.getTime() + expiryDays * 86400 * 1000) : null);
        const passwordExpired = Boolean(expiresAt && expiresAt.getTime() <= Date.now());
        const mustChangePassword = Boolean(existingUser.must_change_password) || passwordExpired;

        const googleUser = {
          id: existingUser.id,
          email: existingUser.email,
          name: existingUser.name,
          role: 'Customer' as const,
          tenantId: existingUser.tenant_id || 'default-tenant',
          mustChangePassword,
          passwordExpired
        };
        const token = await EdgeAuthService.generateToken(googleUser, reqEnv);
        authResult = { success: true, token, user: googleUser };
      } else {
        const { generateRawUuid } = await import('../../../utils/idGenerator');
        authResult = await IAMService.registerCustomer({
          email,
          password: `GoogleOIDC_${generateRawUuid()}!`,
          name,
          firstName,
          surname,
          tenantId: 'default-tenant'
        });
      }

      if (!authResult.success) {
        return res.status(400).json({ success: false, error: authResult.error || 'Google sign-in registration failed.' });
      }

      if (!authResult.user || authResult.user.role !== 'Customer') {
        if (authResult.token) EdgeAuthService.invalidateToken(authResult.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Administrative accounts cannot sign in through Customer Google Sign-In.'
        });
      }

      if (authResult.token) {
        EdgeAuthService.recordTokenActivity(authResult.token);
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(authResult.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);
      }

      return res.json({
        success: true,
        token: authResult.token,
        user: authResult.user
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Google authentication server error.' });
    }
  }));
}
