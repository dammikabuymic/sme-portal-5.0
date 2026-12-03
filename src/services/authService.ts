import { sign, verify } from 'hono/jwt';
import { isProductionEnvironment } from '../server/core/environment';
import { generateRawUuid } from '../utils/idGenerator';
import { EdgeSessionTracker } from './authSessionTracker';

export type AuthUserRole =
  | 'SuperAdmin'
  | 'MerchantAdmin'
  | 'StoreManager'
  | 'Finance'
  | 'CustomerSupport'
  | 'Staff'
  | 'Customer';

export const BACK_OFFICE_AUTH_ROLES = new Set<string>([
  'MerchantAdmin',
  'StoreManager',
  'Finance',
  'CustomerSupport',
  'Staff',
]);

export interface AdminUser {
  id?: string;
  email: string;
  name?: string;
  role: AuthUserRole;
  tenantId?: string;
  mustChangePassword?: boolean;
}

/**
 * Cloudflare-compatible Authentication & Token Service.
 * Uses Web Crypto API standard implementations natively supported by Cloudflare Workers and Pages.
 */
export class EdgeAuthService {
  private static ephemeralDevSecret: string | null = null;

  private static getSecret(contextEnv?: Record<string, any> | null): string {
    const edgeVal = contextEnv && typeof contextEnv === 'object' ? contextEnv.JWT_SECRET : undefined;
    const secret = (typeof edgeVal === 'string' && edgeVal.trim().length > 0)
      ? edgeVal
      : process.env.JWT_SECRET;
    if (!secret) {
      if (isProductionEnvironment(contextEnv)) {
        throw new Error('FAIL_CLOSED: JWT_SECRET environment variable is missing in production environment.');
      }
      if (!this.ephemeralDevSecret) {
        this.ephemeralDevSecret = `${generateRawUuid()}-${generateRawUuid()}`;
      }
      return this.ephemeralDevSecret;
    }
    return secret;
  }

  /**
   * Generates a Cloudflare-compatible JSON Web Token (JWT) for an authenticated session
   */
  static async generateToken(user: AdminUser & { iat?: number }, contextEnv?: Record<string, any> | null): Promise<string> {
    const issuedAtSec = typeof user.iat === 'number' && Number.isFinite(user.iat)
      ? Math.floor(user.iat)
      : Math.floor(Date.now() / 1000);
    const payload = {
      sub: user.email,
      id: user.id,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId || 'default-tenant',
      mustChangePassword: Boolean(user.mustChangePassword),
      jti: generateRawUuid(),
      exp: issuedAtSec + 60 * 60 * 24, // 24 hours expiry
      iat: issuedAtSec,
    };
    const token = await sign(payload, this.getSecret(contextEnv), 'HS256');
    this.recordTokenActivity(token, issuedAtSec * 1000);
    return token;
  }

  static recordTokenActivity(token: string, timestampMs: number = Date.now()): void {
    EdgeSessionTracker.recordTokenActivity(token, timestampMs);
  }

  static registerUserSession(
    email: string,
    token: string,
    options?: {
      clientIp?: string;
      restrictConcurrentSessions?: boolean;
      maxConcurrentSessions?: number;
      enforceIpBinding?: boolean;
    }
  ): void {
    EdgeSessionTracker.registerUserSession(email, token, options);
  }

  static getActiveSessionCount(): number {
    return EdgeSessionTracker.getActiveSessionCount();
  }

  static getRevokedTokenCount(): number {
    return EdgeSessionTracker.getRevokedTokenCount();
  }

  static isClientIpValidForToken(token: string, clientIp?: string, enforceIpBinding?: boolean): boolean {
    return EdgeSessionTracker.isClientIpValidForToken(token, clientIp, enforceIpBinding);
  }

  static isTokenExpiredByIdle(token: string, timeoutMinutes: number = 30): boolean {
    return EdgeSessionTracker.isTokenExpiredByIdle(token, timeoutMinutes);
  }

  static invalidateToken(token: string): void {
    EdgeSessionTracker.invalidateToken(token);
  }

  static isTokenRevoked(token: string): boolean {
    return EdgeSessionTracker.isTokenRevoked(token);
  }

  /**
   * Verifies an edge JWT token and decodes user payload
   */
  static async verifyToken(token: string, contextEnv?: Record<string, any> | null): Promise<AdminUser | null> {
    try {
      if (!token) return null;
      if (this.isTokenRevoked(token)) return null;
      const payload = await verify(token, this.getSecret(contextEnv), 'HS256');
      if (payload && payload.sub && payload.role) {
        return {
          id: payload.id as string | undefined,
          email: payload.sub as string,
          name: payload.name as string | undefined,
          role: payload.role as AuthUserRole,
          tenantId: (payload.tenantId as string) || 'default-tenant',
          mustChangePassword: Boolean(payload.mustChangePassword),
        };
      }
      return null;
    } catch (err: any) {
      if (process.env.NODE_ENV !== 'test') {
        console.warn('[EdgeAuth] Token verification failed:', err.message || err);
      }
      return null;
    }
  }

  /**
   * Cloudflare Edge compatible request authorizer middleware generator
   */
  static middleware(requiredRole?: AuthUserRole) {
    return async (c: any, next: () => Promise<void>) => {
      let token: string | undefined;
      const authHeader = c.req.header('Authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }

      if (!token) {
        const cookieHeader = c.req.header('cookie') || '';
        const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
        if (match) {
          try {
            token = decodeURIComponent(match[1]);
          } catch {
            token = match[1];
          }
        }
      }

      if (!token) {
        return c.json({ success: false, error: 'Unauthorized: Missing or invalid token format.' }, 401);
      }

      // Check server-side security policy (idle timeout & IP binding)
      let timeoutMinutes = 30;
      let enforceIpBinding = false;
      try {
        const { getSecurityPolicy } = await import('../server/services/iam/iamPolicy');
        const secPolicy = await getSecurityPolicy();
        timeoutMinutes = secPolicy.sessionTimeoutMinutes;
        enforceIpBinding = secPolicy.enforceIpBinding;
      } catch {
        try {
          const { readDatabase } = await import('../server/kernel');
          const dbConfig = readDatabase()?.config;
          timeoutMinutes = Math.max(1, Math.min(120, Number(dbConfig?.securitySettings?.sessionTimeoutMinutes) || 30));
          enforceIpBinding = Boolean(dbConfig?.securitySettings?.enforceIpBinding);
        } catch {}
      }

      const reqEnv = (typeof c?.get === 'function' ? c.get('requestSecrets') : undefined) || c?.env;

      if (this.isTokenExpiredByIdle(token, timeoutMinutes)) {
        this.invalidateToken(token);
        const isProdCookie = isProductionEnvironment(reqEnv);
        const fwdProto = String(c?.req?.header?.('x-forwarded-proto') || '').toLowerCase();
        const host = String(c?.req?.header?.('host') || '').toLowerCase();
        const isLocalHttp = (host.startsWith('localhost') || host.startsWith('127.0.0.1')) && fwdProto !== 'https';
        const secureFlag = (fwdProto === 'https' || (isProdCookie && !isLocalHttp)) ? '; Secure' : '';
        if (typeof c?.header === 'function') {
          c.header('Set-Cookie', `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`);
        }
        return c.json({ success: false, code: 'SESSION_EXPIRED', error: 'Unauthorized: Session has expired due to idle inactivity.' }, 401);
      }

      const fwdFor = String(c?.req?.header?.('x-forwarded-for') || '').split(',')[0]?.trim();
      const realIp = String(c?.req?.header?.('x-real-ip') || '').trim();
      const reqIp = fwdFor || realIp || undefined;
      if (!this.isClientIpValidForToken(token, reqIp, enforceIpBinding)) {
        this.invalidateToken(token);
        return c.json({
          success: false,
          code: 'SESSION_IP_MISMATCH',
          error: 'Unauthorized: Session terminated due to client IP binding policy mismatch.'
        }, 401);
      }

      const user = await this.verifyToken(token, reqEnv);

      if (!user) {
        return c.json({ success: false, error: 'Unauthorized: Invalid or expired session.' }, 401);
      }

      // Record successful user activity on server
      this.recordTokenActivity(token);

      if (user.mustChangePassword) {
        return c.json({
          success: false,
          code: 'MUST_CHANGE_PASSWORD',
          error: 'Forbidden: Password change is required before accessing system resources.'
        }, 403);
      }

      // Check authoritative account status, role, and password-change flag from DB / local memory store
      let authoritativeUser: AdminUser = { ...user };
      const reqPath = typeof c?.req?.path === 'string' ? c.req.path : '';
      try {
        const { getNeonSql, isUseNeon } = await import('../server/kernel');
        const sql = getNeonSql();
        const isProd = isProductionEnvironment(reqEnv);
        if (sql && isUseNeon()) {
          try {
            const rows = await sql`
              SELECT id, role, tenant_id, is_active, must_change_password
              FROM users 
              WHERE LOWER(TRIM(email)) = ${user.email.toLowerCase().trim()} 
              LIMIT 1;
            `;
            if (rows && rows.length > 0) {
              const dbRow = rows[0];
              if (!dbRow.is_active) {
                return c.json({ success: false, error: 'Forbidden: Account is deactivated.' }, 403);
              }
              if (Boolean(dbRow.must_change_password) || user.mustChangePassword) {
                return c.json({
                  success: false,
                  code: 'MUST_CHANGE_PASSWORD',
                  error: 'Forbidden: Password change is required before accessing system resources.'
                }, 403);
              }
              authoritativeUser = {
                ...authoritativeUser,
                id: dbRow.id || authoritativeUser.id,
                role: (dbRow.role || authoritativeUser.role) as AdminUser['role'],
                tenantId: dbRow.tenant_id || authoritativeUser.tenantId,
                mustChangePassword: user.mustChangePassword || Boolean(dbRow.must_change_password)
              };
            }
          } catch (sqlErr: any) {
            if (isProd && !reqPath.includes('/db/restore')) {
              return c.json({
                success: false,
                error: 'DATABASE_UNAVAILABLE',
                message: 'Authoritative database connection required in production.'
              }, 503);
            }
            if (!reqPath.includes('/db/restore')) {
              return c.json({
                success: false,
                error: 'DATABASE_UNAVAILABLE',
                message: 'Authoritative database user status lookup failed.'
              }, 503);
            }
          }
        } else if (!isProd && !isUseNeon()) {
          const { memoryUsers } = await import('../server/services/iamService');
          const memUser = memoryUsers.get(user.email.toLowerCase().trim());
          if (memUser) {
            if (!memUser.is_active) {
              return c.json({ success: false, error: 'Forbidden: Account is deactivated.' }, 403);
            }
            if (Boolean(memUser.must_change_password) || user.mustChangePassword) {
              return c.json({
                success: false,
                code: 'MUST_CHANGE_PASSWORD',
                error: 'Forbidden: Password change is required before accessing system resources.'
              }, 403);
            }
            authoritativeUser = {
              ...authoritativeUser,
              id: memUser.id || authoritativeUser.id,
              role: (memUser.role || authoritativeUser.role) as AdminUser['role'],
              tenantId: memUser.tenant_id || authoritativeUser.tenantId,
              mustChangePassword: user.mustChangePassword || Boolean(memUser.must_change_password)
            };
          }
        } else if (isProd && !reqPath.includes('/db/restore')) {
          return c.json({
            success: false,
            error: 'DATABASE_UNAVAILABLE',
            message: 'Authoritative database connection required in production.'
          }, 503);
        }
      } catch (err: any) {
        if (isProductionEnvironment(reqEnv) && !reqPath.includes('/db/restore')) {
          return c.json({
            success: false,
            error: 'DATABASE_UNAVAILABLE',
            message: 'Authoritative database connection required in production.'
          }, 503);
        }
      }

      if (requiredRole === 'SuperAdmin' && authoritativeUser.role !== 'SuperAdmin') {
        return c.json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Forbidden: Insufficient administration permissions.'
        }, 403);
      }

      if (requiredRole === 'MerchantAdmin' && authoritativeUser.role !== 'MerchantAdmin' && authoritativeUser.role !== 'SuperAdmin') {
        return c.json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Forbidden: Insufficient administration permissions.'
        }, 403);
      }

      if (requiredRole === 'Staff' && !BACK_OFFICE_AUTH_ROLES.has(authoritativeUser.role) && authoritativeUser.role !== 'SuperAdmin') {
        return c.json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Forbidden: Insufficient administration permissions.'
        }, 403);
      }

      if (
        (requiredRole === 'StoreManager' || requiredRole === 'Finance' || requiredRole === 'CustomerSupport') &&
        authoritativeUser.role !== requiredRole &&
        authoritativeUser.role !== 'MerchantAdmin' &&
        authoritativeUser.role !== 'SuperAdmin'
      ) {
        return c.json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Forbidden: Insufficient administration permissions.'
        }, 403);
      }

      if (requiredRole === 'Customer') {
        if (authoritativeUser.role === 'SuperAdmin') {
          return c.json({
            success: false,
            code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
            error: 'FORBIDDEN_SEPARATION_OF_DUTIES',
            message: 'SuperAdmin cannot access customer operations.'
          }, 403);
        }
        if (authoritativeUser.role !== 'Customer') {
          return c.json({
            success: false,
            code: 'FORBIDDEN_ROLE_MISMATCH',
            error: 'Forbidden: Customer access only.'
          }, 403);
        }
      }

      // Append verified user context and authoritative tenantId to request state
      c.set('user', authoritativeUser);
      c.set('tenantId', authoritativeUser.tenantId || 'default-tenant');
      await next();
    };
  }
}
