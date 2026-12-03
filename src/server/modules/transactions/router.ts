import { Hono } from 'hono';
import { TransactionRepository } from '../../database/repositories/transactionRepository';
import { EdgeAuthService } from '../../../services/authService';
import { tenantContextMiddleware, requireOnboardingCompleted, rejectSuperAdminBusinessOp, TenantContext, HonoTenantEnv } from '../../middleware/tenantGuard';

export function createTransactionsRouter() {
  const router = new Hono<HonoTenantEnv>();

  // GET /transactions - Server-side paginated payment transactions
  router.get('/transactions', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot access merchant transaction ledgers.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    try {
      const tenant = c.get('tenant') as TenantContext;
      const status = c.req.query('status');
      const provider = c.req.query('provider');
      const limit = c.req.query('limit') ? parseInt(c.req.query('limit')!, 10) : 50;
      const cursor = c.req.query('cursor');
      const offset = c.req.query('offset') ? parseInt(c.req.query('offset')!, 10) : 0;

      const result = await TransactionRepository.listTransactions(tenant.id, {
        status,
        provider,
        limit,
        cursor,
        offset
      });

      return c.json({
        success: true,
        count: result.items.length,
        total: result.total,
        transactions: result.items,
        nextCursor: result.nextCursor,
        hasMore: result.hasMore
      }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_TRANSACTIONS_FAILED', message: err.message }, 500);
    }
  });

  // GET /transactions/:id - Single transaction details
  router.get('/transactions/:id', EdgeAuthService.middleware('Staff'), rejectSuperAdminBusinessOp('SuperAdmin cannot access merchant transaction ledgers.'), requireOnboardingCompleted(), tenantContextMiddleware, async (c) => {
    const id = c.req.param('id') || '';
    const tenant = c.get('tenant') as TenantContext;
    try {
      const txn = await TransactionRepository.getTransactionById(id, tenant.id);
      if (!txn) {
        return c.json({ error: 'TRANSACTION_NOT_FOUND', message: `Transaction '${id}' not found.` }, 404);
      }
      return c.json({ success: true, transaction: txn }, 200);
    } catch (err: any) {
      return c.json({ error: 'FETCH_TRANSACTION_FAILED', message: err.message }, 500);
    }
  });

  return router;
}
