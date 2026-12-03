import { withDatabaseTransaction } from '../../database/transaction';
import { isCloudflareEdgeRuntime, isProductionEnvironment } from '../../core/environment';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import {
  assertNonEmptyCallerTenant,
  createServiceError,
  hasPaymentVerifyPermission,
  isSuperAdminUser,
  removePurchasedItemsFromWishlist,
  shouldUsePostgres,
  type BankSlipTransactionOptions
} from './bankSlipCore';
import { verifyBankPostgres } from './bankSlipVerificationPostgres';
import { verifyBankMemory } from './bankSlipVerificationMemory';

export interface AdminVerifyBankPaymentInput {
  orderId: string;
  approvedAmountLkr?: number;
  requireDualApproval?: boolean;
  notes?: string;
}

export async function executeAtomicAdminBankVerification(
  caller: { id: string; email?: string; role: string; tenantId?: string },
  input: AdminVerifyBankPaymentInput,
  options?: BankSlipTransactionOptions
): Promise<{
  success: boolean;
  idempotent?: boolean;
  code?: string;
  orderId: string;
  paymentId: string;
  slipId?: string;
  receiptNumber?: string;
  verificationNumber?: string;
  fulfillmentStatus: string;
}> {
  if (isSuperAdminUser(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN_SEPARATION_OF_DUTIES', 'SuperAdmin cannot verify bank payments.');
  }

  if (!hasPaymentVerifyPermission(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN', 'Insufficient privileges: payment:verify privilege required.');
  }

  assertNonEmptyCallerTenant(caller);
  const callerTenant = resolveCanonicalTenantId(caller.tenantId!);
  const onboardingResolution = await resolveTenantOnboardingState(callerTenant);
  if (onboardingResolution.unavailable) {
    throw createServiceError(503, 'ONBOARDING_STATUS_UNAVAILABLE', onboardingResolution.message);
  }
  if (!onboardingResolution.completed) {
    throw createServiceError(403, 'STORE_SETUP_REQUIRED', 'Store setup must be completed before verifying bank payment slips.');
  }

  const failClosed = isProductionEnvironment(options?.secrets) || isCloudflareEdgeRuntime(options?.secrets);
  if (failClosed && !shouldUsePostgres()) {
    throw createServiceError(503, 'DATABASE_UNAVAILABLE', 'PostgreSQL/Neon database is required in production or Cloudflare runtime.');
  }

  const txResult = await withDatabaseTransaction(async (tx) => {
    if (failClosed && !tx.isTransactional) {
      throw createServiceError(503, 'TRANSACTION_UNAVAILABLE', 'A real database transaction is required for payment verification.');
    }
    if (shouldUsePostgres()) {
      return await verifyBankPostgres(tx, caller, input);
    }
    return await verifyBankMemory(tx, caller, input);
  }, { secrets: options?.secrets, createPoolFn: options?.createPoolFn });

  try {
    await removePurchasedItemsFromWishlist(txResult.orderId);
  } catch {}
  try {
    const { scheduleReceiptRetentionIfEligible } = await import('../receiptRetentionService');
    await scheduleReceiptRetentionIfEligible(txResult.orderId);
  } catch {}

  return txResult;
}
