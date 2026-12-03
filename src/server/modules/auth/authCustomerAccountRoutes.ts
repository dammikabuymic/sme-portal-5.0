import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { CustomerRepository } from '../../database/repositories/customerRepository';
import { IAMService } from '../../services/iamService';
import {
  validateCustomerName,
  validateCustomerEmail,
  validateCustomerPhone
} from '../../utils/dataValidation';
import { extractSessionToken } from './authSessionRoutes';
import { isProductionEnvironment } from '../../core/environment';
import { rateLimit, checkDistributedRateLimit } from '../../security/rateLimiter';

export function shouldUseSecureCookie(req: any, isProd: boolean): boolean {
  const fwdProto = String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase();
  if (fwdProto === 'https') return true;
  const host = String(req?.headers?.['host'] || '').toLowerCase();
  const isLocalHttp = (host.startsWith('localhost') || host.startsWith('127.0.0.1')) && fwdProto !== 'https';
  return isProd && !isLocalHttp;
}

export function registerAuthCustomerAccountRoutes(router: Hono): void {
  const handleCustomerRegister = adaptHandler(async (req, res) => {
    try {
      const {
        email,
        password,
        confirmPassword,
        name,
        firstName,
        surname,
        phone,
        whatsappNumber,
        address,
        tenantId
      } = req.body || {};

      const effFirstName = (firstName || (name ? String(name).split(' ')[0] : '')).trim();
      const effSurname = (surname || (name && String(name).includes(' ') ? String(name).split(' ').slice(1).join(' ') : '')).trim();

      const fNameVal = validateCustomerName(effFirstName, 'First Name');
      if (!fNameVal.isValid) {
        return res.status(400).json({ success: false, error: fNameVal.error });
      }

      const sNameVal = validateCustomerName(effSurname, 'Surname');
      if (!sNameVal.isValid) {
        return res.status(400).json({ success: false, error: sNameVal.error });
      }

      const emailVal = validateCustomerEmail(String(email || ''));
      if (!emailVal.isValid) {
        return res.status(400).json({ success: false, error: emailVal.error });
      }

      if (phone) {
        const phoneVal = validateCustomerPhone(String(phone), 'Mobile');
        if (!phoneVal.isValid) {
          return res.status(400).json({ success: false, error: phoneVal.error });
        }
      }

      if (whatsappNumber) {
        const waVal = validateCustomerPhone(String(whatsappNumber), 'WhatsApp');
        if (!waVal.isValid) {
          return res.status(400).json({ success: false, error: waVal.error });
        }
      }

      if (!password) {
        return res.status(400).json({ success: false, error: 'Password is required.' });
      }

      if (confirmPassword !== undefined && String(password) !== String(confirmPassword)) {
        return res.status(400).json({ success: false, error: 'Password and confirmation password do not match.' });
      }

      const fullName = `${fNameVal.normalized || effFirstName} ${sNameVal.normalized || effSurname}`.trim();

      const result = await IAMService.registerCustomer({
        email: emailVal.normalized || String(email).trim().toLowerCase(),
        password: String(password),
        name: fullName,
        firstName: fNameVal.normalized || effFirstName,
        surname: sNameVal.normalized || effSurname,
        phone: phone ? String(phone).trim() : undefined,
        whatsappNumber: whatsappNumber ? String(whatsappNumber).trim() : undefined,
        address: address ? String(address).trim() : undefined,
        tenantId: tenantId ? String(tenantId) : undefined
      });

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }

      const reqEnv = req.requestSecrets || req.env;
      const isProd = isProductionEnvironment(reqEnv);
      if (result.token) {
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);
      }

      return res.json({
        success: true,
        token: result.token,
        user: result.user
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Registration failed.' });
    }
  });

  const regLimiter = rateLimit({ limit: 10, windowSeconds: 60, keyPrefix: 'rl:reg' });
  router.post('/customer/register', regLimiter, handleCustomerRegister);
  router.post('/register', regLimiter, handleCustomerRegister);

  const loginLimiter = rateLimit({ limit: 15, windowSeconds: 60, keyPrefix: 'rl:login' });
  router.post('/customer/login', loginLimiter, adaptHandler(async (req, res) => {
    try {
      const { email, password } = req.body || {};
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
        return res.status(401).json({ success: false, error: result.error });
      }

      if (!result.user || result.user.role !== 'Customer') {
        if (result.token) EdgeAuthService.invalidateToken(result.token);
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN_ROLE_MISMATCH',
          error: 'Access Restricted: Administrative accounts cannot sign in through the Customer Portal. Please use the appropriate Admin Console.'
        });
      }

      const isProd = isProductionEnvironment(reqEnv);
      if (result.token) {
        EdgeAuthService.recordTokenActivity(result.token);
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);
      }

      let enrichedUser: Record<string, any> | undefined = result.user;
      if (result.user?.email) {
        try {
          const customerRow = await CustomerRepository.getCustomerByEmail(result.user.email, result.user.tenantId);
          if (customerRow) {
            enrichedUser = {
              ...customerRow,
              ...result.user,
              id: customerRow.id,
              mobileLocked: customerRow.mobileLocked,
              mobileChangeStatus: customerRow.mobileChangeStatus,
              requestedPhone: customerRow.requestedPhone,
              mobileChangeReason: customerRow.mobileChangeReason,
              firstName: customerRow.firstName,
              surname: customerRow.surname,
              addrHomeNo: customerRow.addrHomeNo,
              addrStreet: customerRow.addrStreet,
              addrLine1: customerRow.addrLine1,
              addrLine2: customerRow.addrLine2,
              postalCode: customerRow.postalCode,
              address: customerRow.address,
              phone: customerRow.phone || (result.user as any).phone
            };
          }
        } catch {}
      }

      return res.json({
        success: true,
        token: result.token,
        user: enrichedUser
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Login failed.' });
    }
  }));

  router.post('/customer/logout', adaptHandler(async (req, res) => {
    try {
      const token = extractSessionToken(req);
      if (token) {
        EdgeAuthService.invalidateToken(token);
      }
      const reqEnv = req.requestSecrets || req.env;
      const isProd = isProductionEnvironment(reqEnv);
      const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
      res.setHeader('Set-Cookie', `auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`);
      return res.json({ success: true, message: 'Customer logged out successfully.' });
    } catch {
      return res.status(500).json({ success: false, error: 'Customer logout failed.' });
    }
  }));
}
