import { Hono } from 'hono';
import { adaptHandler, readDatabase, writeDatabase } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { IAMService } from '../../services/iamService';

export function registerAuthPolicyRoutes(router: Hono): void {
  router.get('/password-policy', adaptHandler(async (_req, res) => {
    try {
      const expiryDays = await IAMService.getPasswordExpiryDays();
      return res.json({
        success: true,
        expiryDays,
        options: [0, 30, 90],
        warningDays: 7
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to fetch password policy.' });
    }
  }));

  router.post('/password-policy', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const { expiryDays } = req.body || {};
      const days = parseInt(expiryDays, 10);
      if (![0, 30, 90].includes(days)) {
        return res.status(400).json({ success: false, error: 'Expiry days must be 0 (Never), 30, or 90 days.' });
      }

      const updated = await IAMService.setPasswordExpiryDays(days);
      if (!updated) {
        return res.status(500).json({ success: false, error: 'Failed to update password expiry policy.' });
      }

      return res.json({
        success: true,
        expiryDays: days,
        message: `Password policy updated to ${days === 0 ? 'Never' : `${days} days`}.`
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to update password policy.' });
    }
  }));

  router.get('/session-policy', adaptHandler(async (_req, res) => {
    try {
      const timeoutMinutes = await IAMService.getSessionTimeoutMinutes();
      return res.json({
        success: true,
        timeoutMinutes,
        minMinutes: 1,
        maxMinutes: 120,
        options: [1, 5, 10, 15, 30, 60, 120]
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to fetch session timeout policy.' });
    }
  }));

  router.post('/session-policy', EdgeAuthService.middleware('MerchantAdmin'), adaptHandler(async (req, res) => {
    try {
      const rawMinutes = req.body?.timeoutMinutes;
      const timeoutNum = Number(rawMinutes);
      if (!Number.isFinite(timeoutNum) || !Number.isInteger(timeoutNum) || timeoutNum < 1 || timeoutNum > 120) {
        return res.status(400).json({
          success: false,
          error: 'Session timeout must be a whole number between 1 and 120 minutes.'
        });
      }

      const caller = req.user;
      const result = await IAMService.setSessionTimeoutMinutes(timeoutNum, {
        actorId: caller?.id,
        actorEmail: caller?.email,
        actorRole: caller?.role,
        tenantId: caller?.tenantId
      });

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error || 'Failed to update session timeout policy.' });
      }

      try {
        const { generateAuditLogId } = await import('../../../utils/idGenerator');
        const db = readDatabase();
        if (db) {
          if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
          db.auditLogs.unshift({
            id: generateAuditLogId(),
            user: caller?.email || 'Admin',
            action: 'Session Timeout Policy Updated',
            details: `Idle inactivity timeout configured to ${result.timeoutMinutes} minute(s) across all user roles.`,
            timestamp: new Date().toISOString()
          });
          await writeDatabase(db).catch(() => {});
        }
      } catch {}

      return res.json({
        success: true,
        timeoutMinutes: result.timeoutMinutes,
        message: `Idle session timeout updated to ${result.timeoutMinutes} minute(s).`
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to update session timeout policy.' });
    }
  }));

  router.get('/security-policy', EdgeAuthService.middleware('MerchantAdmin'), adaptHandler(async (_req, res) => {
    try {
      const policy = await IAMService.getSecurityPolicy();
      return res.json({ success: true, policy });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to load security policy.' });
    }
  }));

  router.post('/security-policy', EdgeAuthService.middleware('MerchantAdmin'), adaptHandler(async (req, res) => {
    try {
      const body = req.body || {};
      const caller = req.user;

      if (body.sessionTimeoutMinutes !== undefined) {
        const tm = Number(body.sessionTimeoutMinutes);
        if (!Number.isFinite(tm) || tm < 1 || tm > 120) {
          return res.status(400).json({ success: false, error: 'Session timeout must be between 1 and 120 minutes.' });
        }
      }
      if (body.maxConcurrentSessions !== undefined) {
        const mc = Number(body.maxConcurrentSessions);
        if (!Number.isFinite(mc) || mc < 1 || mc > 10) {
          return res.status(400).json({ success: false, error: 'Max concurrent sessions must be between 1 and 10.' });
        }
      }
      if (body.maxFailedLoginAttempts !== undefined) {
        const mf = Number(body.maxFailedLoginAttempts);
        if (!Number.isFinite(mf) || mf < 3 || mf > 20) {
          return res.status(400).json({ success: false, error: 'Max failed login attempts must be between 3 and 20.' });
        }
      }

      const result = await IAMService.setSecurityPolicy({
        sessionTimeoutMinutes: body.sessionTimeoutMinutes !== undefined ? Number(body.sessionTimeoutMinutes) : undefined,
        restrictConcurrentSessions: typeof body.restrictConcurrentSessions === 'boolean' ? body.restrictConcurrentSessions : undefined,
        maxConcurrentSessions: body.maxConcurrentSessions !== undefined ? Number(body.maxConcurrentSessions) : undefined,
        enforceIpBinding: typeof body.enforceIpBinding === 'boolean' ? body.enforceIpBinding : undefined,
        maxFailedLoginAttempts: body.maxFailedLoginAttempts !== undefined ? Number(body.maxFailedLoginAttempts) : undefined,
      }, {
        actorId: caller?.id,
        actorEmail: caller?.email,
        actorRole: caller?.role,
        tenantId: caller?.tenantId,
      });

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error || 'Failed to update security policy.' });
      }

      try {
        const { generateAuditLogId } = await import('../../../utils/idGenerator');
        const db = readDatabase();
        if (db) {
          if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
          db.auditLogs.unshift({
            id: generateAuditLogId(),
            user: caller?.email || 'Admin',
            action: 'Security Policy Updated',
            details: `Timeout=${result.policy.sessionTimeoutMinutes}m, ConcurrentLimit=${result.policy.restrictConcurrentSessions ? result.policy.maxConcurrentSessions : 'Off'}, IPBinding=${result.policy.enforceIpBinding ? 'On' : 'Off'}, MaxFailedAttempts=${result.policy.maxFailedLoginAttempts}`,
            timestamp: new Date().toISOString()
          });
          await writeDatabase(db).catch(() => {});
        }
      } catch {}

      return res.json({
        success: true,
        policy: result.policy,
        message: 'Security policy saved and enforced across server sessions.'
      });
    } catch {
      return res.status(500).json({ success: false, error: 'Failed to update security policy.' });
    }
  }));
}
