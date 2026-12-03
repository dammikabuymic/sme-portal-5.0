import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { IAMService } from '../../services/iamService';
import { isProductionEnvironment } from '../../core/environment';
import { rateLimit } from '../../security/rateLimiter';

function shouldUseSecureCookie(req: any, isProd: boolean): boolean {
  const fwdProto = String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase();
  if (fwdProto === 'https') return true;
  const host = String(req?.headers?.['host'] || '').toLowerCase();
  const isLocalHttp = (host.startsWith('localhost') || host.startsWith('127.0.0.1')) && fwdProto !== 'https';
  return isProd && !isLocalHttp;
}

export function registerAuthForgotRoutes(router: Hono): void {
  /**
   * Request Password Reset Code (Forgot Password)
   * Anti-enumeration and rate-limited.
   */
  const handleForgotPasswordRequest = adaptHandler(async (req, res) => {
    try {
      const { email, portalType } = req.body || {};
      const clientIp = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '127.0.0.1';
      const reqEnv = req.requestSecrets || req.env;
      const result = await IAMService.requestPasswordResetCode(
        String(email || ''),
        portalType || 'customer',
        String(clientIp),
        reqEnv
      );

      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Password reset request failed: ' + err.message });
    }
  });

  const forgotLimiter = rateLimit({ limit: 10, windowSeconds: 60, keyPrefix: 'rl:forgot' });
  router.post('/forgot-password/request', forgotLimiter, handleForgotPasswordRequest);
  router.post('/customer/forgot-password/request', forgotLimiter, handleForgotPasswordRequest);

  /**
   * Verify Password Reset Code
   * Validates code, attempt limits, and SuperAdmin recovery challenge.
   */
  const handleForgotPasswordVerify = adaptHandler(async (req, res) => {
    try {
      const { email, code, portalType, masterSecret } = req.body || {};
      const reqEnv = req.requestSecrets || req.env;
      const result = await IAMService.verifyPasswordResetCode(
        String(email || ''),
        String(code || ''),
        portalType || 'customer',
        masterSecret ? String(masterSecret) : undefined,
        reqEnv
      );

      if (!result.success) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Verification failed: ' + err.message });
    }
  });

  const verifyLimiter = rateLimit({ limit: 15, windowSeconds: 60, keyPrefix: 'rl:forgot-verify' });
  router.post('/forgot-password/verify-code', verifyLimiter, handleForgotPasswordVerify);
  router.post('/customer/forgot-password/verify-code', verifyLimiter, handleForgotPasswordVerify);

  /**
   * Complete Password Reset
   * Enforces complexity policy, 1-year history check, and updates password.
   */
  const handleForgotPasswordReset = adaptHandler(async (req, res) => {
    try {
      const { email, resetToken, newPassword, confirmPassword, portalType, masterSecret } = req.body || {};
      const reqEnv = req.requestSecrets || req.env;
      const result = await IAMService.completePasswordReset(
        String(email || ''),
        String(resetToken || ''),
        String(newPassword || ''),
        String(confirmPassword || ''),
        portalType || 'customer',
        masterSecret ? String(masterSecret) : undefined,
        reqEnv
      );

      if (!result.success) {
        return res.status(400).json(result);
      }

      const isProd = isProductionEnvironment(reqEnv);
      if (result.token) {
        const secureFlag = shouldUseSecureCookie(req, isProd) ? '; Secure' : '';
        res.setHeader('Set-Cookie', `auth_token=${encodeURIComponent(result.token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secureFlag}`);
      }

      return res.json({
        ...result,
        token: result.token
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Password reset completion failed: ' + err.message });
    }
  });

  const resetLimiter = rateLimit({ limit: 10, windowSeconds: 60, keyPrefix: 'rl:forgot-reset' });
  router.post('/forgot-password/reset', resetLimiter, handleForgotPasswordReset);
  router.post('/customer/forgot-password/reset', resetLimiter, handleForgotPasswordReset);
}
