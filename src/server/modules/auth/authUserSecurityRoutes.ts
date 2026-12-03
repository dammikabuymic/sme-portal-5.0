import { Hono } from 'hono';
import { adaptHandler } from '../../kernel';
import { EdgeAuthService } from '../../../services/authService';
import { IAMService } from '../../services/iamService';
import { getInstallationIdentity } from '../../core/environment';
import { tenantContextMiddleware, requireOnboardingCompleted, getTenantFromDb } from '../../middleware/tenantGuard';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { UpgradeRequestRepository } from '../../database/repositories/upgradeRequestRepository';
import { resolveAuthManagementCaller } from './authUserCrudRoutes';

export function registerAuthUserSecurityRoutes(router: Hono): void {
  router.post('/users/:id/reset-password', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      const { id } = req.params;
      const { newPassword, mustChangePassword } = req.body || {};

      const users = await IAMService.listUsers();
      const target = users.find((u: any) => u.id === id);

      if (!target) {
        return res.status(404).json({ success: false, error: 'User not found.' });
      }

      if (caller.role !== 'SuperAdmin') {
        const targetTenant = (target as any).tenant_id || target.tenantId;
        if (targetTenant && caller.tenantId && resolveCanonicalTenantId(targetTenant) !== resolveCanonicalTenantId(caller.tenantId)) {
          return res.status(403).json({
            success: false,
            code: 'CROSS_TENANT_FORBIDDEN',
            error: 'CROSS_TENANT_FORBIDDEN',
            message: 'Access denied: Cannot reset passwords for users belonging to another merchant tenant.'
          });
        }

        if (target.role === 'SuperAdmin') {
          return res.status(403).json({
            success: false,
            error: 'Permission Denied: Admins cannot reset Super Admin passwords.'
          });
        }

        if (target.role === 'MerchantAdmin' && target.id !== caller.id) {
          return res.status(403).json({
            success: false,
            error: 'Permission Denied: Only Super Admin has authority to reset Merchant Admin passwords.'
          });
        }
      }

      const reqEnv = req.requestSecrets || req.env;
      const result = await IAMService.adminResetPassword(
        id,
        newPassword,
        mustChangePassword !== undefined ? Boolean(mustChangePassword) : true,
        reqEnv
      );

      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error });
      }

      try {
        const { CentralPasswordAdapter } = await import('../../services/centralPasswordAdapter');
        await CentralPasswordAdapter.dispatchEvent({
          eventType: 'PASSWORD_RESET',
          userId: target.id,
          userEmail: target.email,
          userRole: target.role,
          performedBy: caller.email,
          tenantId: target.tenant_id || target.tenantId || 'default-tenant'
        });
      } catch (cpErr: any) {
        console.warn('[AuthUserManagement] Central password adapter reset notice:', cpErr.message);
      }

      return res.json({
        success: true,
        message: 'Password reset successfully.',
        temporaryPassword: result.temporaryPassword
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to reset password: ' + err.message });
    }
  }));

  router.post('/users/:id/unlock', EdgeAuthService.middleware('SuperAdmin'), adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller || caller.role !== 'SuperAdmin') {
        return res.status(403).json({
          success: false,
          error: 'Permission Denied: Only authorized Super Administrators can unlock accounts.'
        });
      }

      const { id } = req.params;
      const users = await IAMService.listUsers();
      const target = users.find((u: any) => u.id === id);

      if (!target) {
        return res.status(404).json({ success: false, error: 'User account not found.' });
      }

      const unlockResult = await IAMService.unlockUser(id, caller.email);
      if (!unlockResult.success) {
        return res.status(400).json({ success: false, error: unlockResult.error });
      }

      try {
        const { CentralPasswordAdapter } = await import('../../services/centralPasswordAdapter');
        await CentralPasswordAdapter.dispatchEvent({
          eventType: 'ACCOUNT_UNLOCKED',
          userId: target.id,
          userEmail: target.email,
          userRole: target.role,
          performedBy: caller.email,
          tenantId: target.tenant_id || target.tenantId || 'default-tenant'
        });
      } catch (cpErr: any) {
        console.warn('[AuthUserManagement] Central password adapter unlock notice:', cpErr.message);
      }

      return res.json({
        success: true,
        message: `Account for '${target.email}' has been successfully unlocked.`,
        user: unlockResult.user
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to unlock account: ' + err.message });
    }
  }));

  router.get('/admin-upgrade-request', EdgeAuthService.middleware('Staff'), adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      const tenantId = caller.role === 'SuperAdmin' ? undefined : (caller.tenantId || 'default-tenant');
      const filtered = await UpgradeRequestRepository.listRequests({ tenantId });

      return res.json({
        success: true,
        requests: filtered
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to retrieve upgrade requests: ' + err.message });
    }
  }));

  router.post('/admin-upgrade-request', EdgeAuthService.middleware('MerchantAdmin'), requireOnboardingCompleted(), tenantContextMiddleware, adaptHandler(async (req, res) => {
    try {
      const caller = await resolveAuthManagementCaller(req);
      if (!caller) {
        return res.status(401).json({ success: false, error: 'Unauthorized.' });
      }

      const { requestedBundle, note } = req.body || {};
      const bundleNum = Number(requestedBundle);

      if (![2, 5, 10].includes(bundleNum)) {
        return res.status(400).json({
          success: false,
          error: 'INVALID_BUNDLE_SIZE',
          message: 'Requested admin capacity bundle must be 2, 5, or 10 additional standard Admin profiles.'
        });
      }

      const identity = getInstallationIdentity();
      const targetTenantId = caller.tenantId || 'default-tenant';
      const tenantCtx = await getTenantFromDb(targetTenantId).catch(() => null);

      const upgradeRequest = await UpgradeRequestRepository.createRequest({
        installationId: identity.installationId,
        tenantId: targetTenantId,
        storeName: tenantCtx?.name,
        requestType: 'admin_quota',
        requestedBundle: bundleNum,
        currentPlan: tenantCtx?.planType || identity.configuredPlan,
        requesterEmail: caller.email,
        requesterName: caller.name,
        requesterRole: caller.role,
        note: note ? String(note).trim() : 'Admin profile capacity expansion request'
      });

      return res.status(201).json({
        success: true,
        message: `Admin quota upgrade request for bundle of ${bundleNum} standard admin profiles submitted successfully. Request recorded as pending review without activating unpaid capacity.`,
        request: upgradeRequest
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to record upgrade request: ' + err.message });
    }
  }));
}
