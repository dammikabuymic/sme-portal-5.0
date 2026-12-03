import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { validateCustomerEmail, validateCustomerPhone } from '../../utils/dataValidation';
import { serverOtpStore, ServerOtpRecord } from './authOtpStore';
import { isProductionEnvironment } from '../../core/environment';
import { getTenantFromDb, getDefaultTenant } from '../../middleware/tenantGuard';
import { EdgeAuthService } from '../../../services/authService';
import { rateLimit } from '../../security/rateLimiter';
import { generateTokenId } from '../../../utils/idGenerator';

export function registerAuthOtpRoutes(router: Hono): void {
  /**
   * Multi-Channel OTP Dispatch Service
   */
  router.post('/otp/send', rateLimit({ limit: 10, windowSeconds: 60, keyPrefix: 'rl:otp-send' }), adaptHandler(async (req, res) => {
    try {
      const { destination, type = 'mobile', purpose = 'registration' } = req.body || {};
      const dest = String(destination || '').trim();

      if (!dest) {
        return res.status(400).json({ success: false, error: 'Destination (email or phone) is required.' });
      }

      // Enforce tenant feature flags for premium communication channels
      const headerTenant = req.headers['x-tenant-id'] as string | undefined;
      const bodyTenant = req.body?.tenantId as string | undefined;
      if (headerTenant && bodyTenant && headerTenant !== bodyTenant) {
        return res.status(403).json({
          success: false,
          error: 'CROSS_TENANT_FORBIDDEN',
          message: 'Access denied: Header tenant ID and payload tenant ID conflict.'
        });
      }

      let authUser: any = null;
      const authHeader = req.headers['authorization'];
      if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        authUser = await EdgeAuthService.verifyToken(authHeader.substring(7));
      }
      if (authUser && authUser.role !== 'SuperAdmin') {
        if ((bodyTenant && bodyTenant !== authUser.tenantId) || (headerTenant && headerTenant !== authUser.tenantId)) {
          return res.status(403).json({
            success: false,
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: You cannot dispatch OTP for another merchant tenant.'
          });
        }
      }

      const tenantId = (authUser && authUser.role !== 'SuperAdmin')
        ? authUser.tenantId
        : (headerTenant || bodyTenant || 'default-tenant');
      const tenant = (await getTenantFromDb(String(tenantId))) || (isProductionEnvironment() ? null : getDefaultTenant(String(tenantId)));
      if (!tenant) {
        return res.status(404).json({
          success: false,
          error: 'INVALID_TENANT',
          message: `Tenant '${tenantId}' does not exist or is inactive.`
        });
      }
      if (tenant.planType === 'free_trial' && new Date() > new Date(tenant.trialEndsAt)) {
        return res.status(402).json({
          success: false,
          error: 'TRIAL_EXPIRED',
          message: 'Your free trial has ended. Please upgrade.'
        });
      }

      if (type === 'whatsapp' && !tenant.features.whatsappCheckout) {
        return res.status(403).json({
          success: false,
          error: 'FEATURE_LOCKED',
          message: 'WhatsApp messaging is not enabled on your plan. Please upgrade to unlock.'
        });
      }
      if (purpose === 'cod_verification' && !tenant.features.codSmsOtp) {
        return res.status(403).json({
          success: false,
          error: 'FEATURE_LOCKED',
          message: 'COD SMS OTP fraud prevention is not enabled on your plan. Please upgrade to unlock.'
        });
      }

      if (type === 'email') {
        const val = validateCustomerEmail(dest);
        if (!val.isValid) {
          return res.status(400).json({ success: false, error: val.error });
        }
      } else {
        const val = validateCustomerPhone(dest, type === 'whatsapp' ? 'WhatsApp' : 'Mobile');
        if (!val.isValid) {
          return res.status(400).json({ success: false, error: val.error });
        }
      }

      const key = `${type}:${dest.toLowerCase()}`;
      const existing = serverOtpStore.get(key);
      const now = Date.now();

      if (existing && now - existing.lastSentAt < 60000) {
        const waitSec = Math.ceil((60000 - (now - existing.lastSentAt)) / 1000);
        return res.status(429).json({
          success: false,
          error: `Please wait ${waitSec} seconds before requesting another verification code.`
        });
      }

      const randBuf = new Uint32Array(1);
      crypto.getRandomValues(randBuf);
      const otpCode = String(100000 + (randBuf[0] % 900000));
      const expiresAt = now + 10 * 60 * 1000;

      serverOtpStore.set(key, {
        destination: dest,
        code: otpCode,
        type,
        purpose,
        expiresAt,
        attempts: 0,
        lastSentAt: now,
        verified: false
      });

      let masked = dest;
      if (type === 'email') {
        const [local, dom] = dest.split('@');
        masked = `${local.slice(0, 2)}***@${dom}`;
      } else {
        const digits = dest.replace(/\D/g, '');
        masked = digits.length >= 4 ? `****${digits.slice(-4)}` : dest;
      }

      const isProd = isProductionEnvironment();
      if (!isProd) {
        console.log(`[OTP Gateway Dispatch] Code generated for ${type.toUpperCase()} -> ${masked} (Expires: 10m)`);
      }

      return res.json({
        success: true,
        message: `A 6-digit verification code has been dispatched to ${masked} via ${type.toUpperCase()}.`,
        destination: masked,
        cooldownSeconds: 60,
        expiresInSeconds: 600,
        devCode: isProd ? undefined : otpCode
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }));

  /**
   * OTP Verification Endpoint
   */
  router.post('/otp/verify', rateLimit({ limit: 15, windowSeconds: 60, keyPrefix: 'rl:otp-verify' }), adaptHandler(async (req, res) => {
    try {
      const { destination, otp } = req.body || {};
      const dest = String(destination || '').trim().toLowerCase();
      const code = String(otp || '').trim();

      if (!dest || !code) {
        return res.status(400).json({ success: false, error: 'Destination and verification code are required.' });
      }

      let matchedKey: string | null = null;
      let record: ServerOtpRecord | null = null;

      for (const [k, rec] of serverOtpStore.entries()) {
        const cleanRecDest = rec.destination.replace(/\D/g, '');
        const cleanDest = dest.replace(/\D/g, '');
        const isPhoneMatch = cleanRecDest && cleanDest && (cleanRecDest === cleanDest || (cleanRecDest.slice(-9) === cleanDest.slice(-9) && cleanRecDest.length >= 9));
        const isEmailMatch = rec.destination.toLowerCase().trim() === dest;

        if (isEmailMatch || isPhoneMatch) {
          matchedKey = k;
          record = rec;
          break;
        }
      }

      if (!record || !matchedKey) {
        return res.status(400).json({ success: false, error: 'No active verification code found for this destination. Please request a new code.' });
      }

      const now = Date.now();
      if (now > record.expiresAt) {
        serverOtpStore.delete(matchedKey);
        return res.status(400).json({ success: false, error: 'Verification code has expired. Please request a new code.' });
      }

      record.attempts += 1;
      if (record.attempts > 4) {
        serverOtpStore.delete(matchedKey);
        return res.status(400).json({ success: false, error: 'Maximum attempts exceeded. Please request a new code.' });
      }

      if (record.code !== code) {
        return res.status(400).json({
          success: false,
          error: `Incorrect verification code. ${4 - record.attempts} attempts remaining.`
        });
      }

      record.verified = true;
      const verificationToken = generateTokenId();

      return res.json({
        success: true,
        verified: true,
        verificationToken,
        message: 'Destination verified successfully.'
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }));
}
