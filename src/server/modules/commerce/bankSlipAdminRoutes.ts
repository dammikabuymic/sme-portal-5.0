import { Hono } from 'hono';
import { EdgeAuthService } from '../../../services/authService';
import {
  saveReconciliationData,
  executeAtomicAdminBankVerification,
  executeAtomicPaymentFailureOrReversal,
  hasPaymentVerifyPermission
} from '../../services/bankSlipService';
import {
  toggleRetentionHold,
  processEligibleReceiptCleanups,
  processExpiredOrphanUploads
} from '../../services/receiptRetentionService';
import {
  requireOnboardingCompleted,
  resolveStrictCallerTenant
} from '../../middleware/tenantGuard';
import { requirePaymentVerifyRole } from './bankSlipCustomerRoutes';

export function registerBankSlipAdminRoutes(router: Hono<any>): void {
  // 3. Admin / Finance: Save Reconciliation & Statement Match
  router.post(
    '/commercial/admin/payment/save-reconciliation',
    EdgeAuthService.middleware(),
    requirePaymentVerifyRole(),
    requireOnboardingCompleted(),
    async (c: any) => {
      const user = c.get('user');
      if (!user || (!user.id && !user.email)) {
        return c.json({ error: 'UNAUTHORIZED' }, 401);
      }

      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON' }, 400);
      }

      if (!body.orderId) {
        return c.json({ error: 'MISSING_ORDER_ID', message: 'orderId is required.' }, 400);
      }

      try {
        const result = await saveReconciliationData(
          {
            id: String(user.id || user.email),
            email: user.email,
            role: user.role,
            tenantId: user.tenantId
          },
          {
            orderId: String(body.orderId),
            referenceNo: body.referenceNo !== undefined ? String(body.referenceNo) : undefined,
            amountLkr: body.amountLkr !== undefined ? Number(body.amountLkr) : undefined,
            bankName: body.bankName !== undefined ? String(body.bankName) : undefined,
            branchName: body.branchName !== undefined ? String(body.branchName) : undefined,
            depositDate: body.depositDate !== undefined ? String(body.depositDate) : undefined,
            statementMatchDate: body.statementMatchDate !== undefined ? String(body.statementMatchDate) : undefined,
            isStatementMatched: Boolean(body.isStatementMatched),
            notes: body.notes !== undefined ? String(body.notes) : undefined
          },
          { secrets: c.get('requestSecrets') || c.env }
        );
        return c.json(result, 200);
      } catch (err: any) {
        return c.json(
          {
            success: false,
            code: err.code || 'RECONCILIATION_SAVE_FAILED',
            error: err.code || 'RECONCILIATION_SAVE_FAILED',
            message: err.message
          },
          (err.statusCode || err.status || 400) as any
        );
      }
    }
  );

  // 4. Admin / Finance: Atomic Verification & Fulfillment Unlock
  router.post(
    '/commercial/admin/payment/verify',
    EdgeAuthService.middleware(),
    requirePaymentVerifyRole(),
    requireOnboardingCompleted(),
    async (c: any) => {
      const user = c.get('user');
      if (!user || (!user.id && !user.email)) {
        return c.json({ error: 'UNAUTHORIZED' }, 401);
      }

      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON' }, 400);
      }

      if (!body.orderId) {
        return c.json({ error: 'MISSING_ORDER_ID', message: 'orderId is required.' }, 400);
      }

      try {
        const result = await executeAtomicAdminBankVerification(
          {
            id: String(user.id || user.email),
            email: user.email,
            role: user.role,
            tenantId: user.tenantId
          },
          {
            orderId: String(body.orderId),
            approvedAmountLkr: body.approvedAmountLkr !== undefined ? Number(body.approvedAmountLkr) : undefined,
            requireDualApproval: Boolean(body.requireDualApproval),
            notes: body.notes ? String(body.notes) : undefined
          },
          { secrets: c.get('requestSecrets') || c.env }
        );
        return c.json(result, 200);
      } catch (err: any) {
        return c.json(
          {
            success: false,
            code: err.code || 'PAYMENT_VERIFICATION_FAILED',
            error: err.code || 'PAYMENT_VERIFICATION_FAILED',
            message: err.message
          },
          (err.statusCode || err.status || 400) as any
        );
      }
    }
  );

  // 5. Admin / Finance: Atomic Rejection & Reservation Release
  router.post(
    '/commercial/admin/payment/reject',
    EdgeAuthService.middleware(),
    requirePaymentVerifyRole(),
    requireOnboardingCompleted(),
    async (c: any) => {
      const user = c.get('user');
      if (!user || (!user.id && !user.email)) {
        return c.json({ error: 'UNAUTHORIZED' }, 401);
      }

      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON' }, 400);
      }

      if (!body.orderId || !body.rejectionReason) {
        return c.json({ error: 'MISSING_FIELDS', message: 'orderId and rejectionReason are required.' }, 400);
      }

      try {
        const result = await executeAtomicPaymentFailureOrReversal(
          {
            id: String(user.id || user.email),
            email: user.email,
            role: user.role,
            tenantId: user.tenantId
          },
          {
            orderId: String(body.orderId),
            rejectionReason: String(body.rejectionReason)
          },
          { secrets: c.get('requestSecrets') || c.env }
        );
        return c.json(result, 200);
      } catch (err: any) {
        return c.json(
          {
            success: false,
            code: err.code || 'PAYMENT_REJECTION_FAILED',
            error: err.code || 'PAYMENT_REJECTION_FAILED',
            message: err.message
          },
          (err.statusCode || err.status || 400) as any
        );
      }
    }
  );

  // 6. Admin / Finance: Toggle Retention Hold on Bank Slip
  router.post(
    '/commercial/admin/payment/retention-hold',
    EdgeAuthService.middleware(),
    requirePaymentVerifyRole(),
    requireOnboardingCompleted(),
    async (c: any) => {
      const user = c.get('user');
      if (!user || (!user.id && !user.email)) {
        return c.json({ error: 'UNAUTHORIZED' }, 401);
      }

      let body: any = {};
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'INVALID_JSON' }, 400);
      }

      if (!body.slipId || body.hold === undefined) {
        return c.json({ error: 'MISSING_FIELDS', message: 'slipId and hold are required.' }, 400);
      }

      try {
        const result = await toggleRetentionHold(
          { id: String(user.id || user.email), role: user.role, tenantId: user.tenantId },
          { slipId: String(body.slipId), hold: Boolean(body.hold), reason: body.reason ? String(body.reason) : undefined }
        );
        return c.json(result, 200);
      } catch (err: any) {
        return c.json(
          {
            success: false,
            code: err.code || 'RETENTION_HOLD_FAILED',
            error: err.code || 'RETENTION_HOLD_FAILED',
            message: err.message
          },
          (err.statusCode || err.status || 400) as any
        );
      }
    }
  );

  // 7. Admin / Finance: Trigger Manual Retention Cleanup Sweep
  router.post(
    '/commercial/admin/retention/run',
    EdgeAuthService.middleware(),
    requirePaymentVerifyRole(),
    requireOnboardingCompleted(),
    async (c: any) => {
      const user = c.get('user');
      if (!user || !hasPaymentVerifyPermission(user.role)) {
        return c.json({ error: 'FORBIDDEN', message: 'Payment verification privileges required.' }, 403);
      }

      let scopedTenantId: string | undefined;
      try {
        const resolved = resolveStrictCallerTenant({
          user,
          headerTenant: c.req.header('x-tenant-id'),
          queryTenant: c.req.query('tenantId')
        });
        scopedTenantId = user.role === 'SuperAdmin'
          ? (c.req.header('x-tenant-id') || c.req.query('tenantId') || undefined)
          : resolved.tenantId;
      } catch (tenantErr: any) {
        return c.json({
          success: false,
          code: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          error: tenantErr.code || 'CROSS_TENANT_FORBIDDEN',
          message: tenantErr.message
        }, (tenantErr.statusCode || tenantErr.status || 403) as any);
      }

      try {
        const cleanups = await processEligibleReceiptCleanups(scopedTenantId ? { tenantId: scopedTenantId } : {});
        const orphans = await processExpiredOrphanUploads(scopedTenantId ? { tenantId: scopedTenantId } : {});
        return c.json({ success: true, cleanups, orphans }, 200);
      } catch (err: any) {
        return c.json({
          success: false,
          code: err.code || 'RETENTION_SWEEP_FAILED',
          error: err.code || 'RETENTION_SWEEP_FAILED',
          message: err.message
        }, (err.statusCode || err.status || 500) as any);
      }
    }
  );
}
