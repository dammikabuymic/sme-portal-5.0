import { BACK_OFFICE_AUTH_ROLES } from '../../../services/authService';

export function extractClientIp(req: any): string | undefined {
  const fwdFor = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0]?.trim();
  const realIp = String(req?.headers?.['x-real-ip'] || '').trim();
  return fwdFor || realIp || undefined;
}

export function extractSessionToken(req: any): string | undefined {
  const authHeader = req.headers?.['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  if (req.cookies?.auth_token) {
    return req.cookies.auth_token;
  }
  const cookieHeader = req.headers?.['cookie'] || '';
  if (cookieHeader) {
    const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
    if (match) {
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return match[1];
      }
    }
  }
  return undefined;
}

export function shouldUseSecureCookie(req: any, isProd: boolean): boolean {
  const fwdProto = String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase();
  if (fwdProto === 'https') return true;
  const host = String(req?.headers?.['host'] || '').toLowerCase();
  const isLocalHttp = (host.startsWith('localhost') || host.startsWith('127.0.0.1')) && fwdProto !== 'https';
  return isProd && !isLocalHttp;
}

export function checkPortalScopeAccess(
  portalScope: string,
  role: string
): { allowed: true } | { allowed: false; code: string; error: string } {
  const scope = portalScope.trim().toLowerCase();
  if (!scope) return { allowed: true };

  if (scope === 'customer') {
    if (role === 'SuperAdmin') {
      return {
        allowed: false,
        code: 'FORBIDDEN_SEPARATION_OF_DUTIES',
        error: 'Access Restricted: Super Admin sessions cannot access customer operations.'
      };
    }
    if (role !== 'Customer') {
      return {
        allowed: false,
        code: 'FORBIDDEN_ROLE_MISMATCH',
        error: 'Access Restricted: Customer accounts only.'
      };
    }
    return { allowed: true };
  }

  if (scope === 'admin') {
    if (!BACK_OFFICE_AUTH_ROLES.has(role)) {
      return {
        allowed: false,
        code: 'FORBIDDEN_ROLE_MISMATCH',
        error: role === 'SuperAdmin'
          ? 'Access Restricted: Super Admin accounts must sign in through the dedicated Super Admin Console.'
          : 'Access Restricted: Merchant Administrator or Store Staff accounts only.'
      };
    }
    return { allowed: true };
  }

  if (scope === 'superadmin') {
    if (role !== 'SuperAdmin') {
      return {
        allowed: false,
        code: 'FORBIDDEN_ROLE_MISMATCH',
        error: 'Access Restricted: Platform Super Admin accounts only.'
      };
    }
    return { allowed: true };
  }

  return { allowed: true };
}
