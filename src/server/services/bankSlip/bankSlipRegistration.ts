import { withDatabaseTransaction } from '../../database/transaction';
import { getCachedDb, readDatabase } from '../../kernel';
import { isCloudflareEdgeRuntime, isProductionEnvironment } from '../../core/environment';
import {
  validateSlipUrlOrData,
  normalizeBankReference
} from '../bankSlipValidationService';
import { resolveCanonicalTenantId } from '../../../utils/idGenerator';
import { resolveTenantOnboardingState } from '../../middleware/tenantGuard';
import {
  assertNonEmptyCallerTenant,
  createServiceError,
  isSuperAdminUser,
  shouldUsePostgres,
  type BankSlipTransactionOptions
} from './bankSlipCore';
import { registerBankSlipPostgres } from './bankSlipRegistrationPostgres';
import { registerBankSlipMemory } from './bankSlipRegistrationMemory';

export interface RegisterBankSlipInput {
  orderId: string;
  uploadId?: string;
  referenceNo: string;
  amountLkr: number;
  slipUrl: string;
  cloudinaryPublicId?: string;
  depositorName?: string;
  depositDate?: string;
  bankName?: string;
  branchName?: string;
  lastFourDigits?: string;
  destinationAccount?: string;
  notes?: string;
  fileHash?: string;
  resourceType?: 'image' | 'raw' | string;
  format?: string;
  originalFilename?: string;
  fileMimeType?: string;
}

export async function registerOrUpdateBankSlip(
  caller: { id: string; email?: string; role: string; tenantId?: string },
  input: RegisterBankSlipInput,
  options?: BankSlipTransactionOptions
): Promise<{
  success: boolean;
  idempotent?: boolean;
  orderId: string;
  paymentId: string;
  slipId: string;
  status: string;
  referenceNo: string;
  slip: any;
}> {
  if (isSuperAdminUser(caller.role)) {
    throw createServiceError(403, 'FORBIDDEN_SEPARATION_OF_DUTIES', 'SuperAdmin cannot register bank slips.');
  }
  assertNonEmptyCallerTenant(caller);
  const tenantId = resolveCanonicalTenantId(caller.tenantId);

  const onboardingResolution = await resolveTenantOnboardingState(tenantId);
  if (onboardingResolution.unavailable) {
    throw createServiceError(503, 'ONBOARDING_STATUS_UNAVAILABLE', onboardingResolution.message);
  }
  if (!onboardingResolution.completed) {
    throw createServiceError(403, 'STORE_SETUP_REQUIRED', 'Store setup must be completed before registering bank deposit slips.');
  }

  const depositorName = String(input.depositorName || '').trim();
  if (!depositorName || depositorName.length < 2) {
    throw createServiceError(400, 'INVALID_DEPOSITOR_NAME', 'Depositor name is required (min 2 characters).');
  }

  const refCheck = normalizeBankReference(input.referenceNo);
  if (!refCheck.valid) {
    throw createServiceError(400, 'INVALID_PAYMENT_REFERENCE', refCheck.message || 'Invalid bank reference.');
  }
  const cleanRef = refCheck.normalized;

  const urlCheck = await validateSlipUrlOrData(input.slipUrl, input.originalFilename);
  if (!urlCheck.valid) {
    throw createServiceError(400, urlCheck.code || 'INVALID_SLIP_URL', urlCheck.message || 'Invalid bank slip attachment.');
  }

  if (input.destinationAccount) {
    const dbSnap = getCachedDb() || readDatabase();
    const accounts: any[] = dbSnap?.config?.bankAccounts || [];
    if (accounts.length > 0) {
      const matchedAcc = accounts.find(
        (a) => a.id === input.destinationAccount || a.accountNo === input.destinationAccount || a.bankName === input.destinationAccount
      );
      if (matchedAcc && matchedAcc.active === false) {
        throw createServiceError(400, 'INVALID_DESTINATION_ACCOUNT', 'Selected destination bank account is inactive.');
      }
    }
  }

  const failClosed = isProductionEnvironment(options?.secrets) || isCloudflareEdgeRuntime(options?.secrets);
  if (failClosed && !shouldUsePostgres()) {
    throw createServiceError(503, 'DATABASE_UNAVAILABLE', 'PostgreSQL/Neon database is required in production or Cloudflare runtime.');
  }

  return await withDatabaseTransaction(async (tx) => {
    if (failClosed && !tx.isTransactional) {
      throw createServiceError(503, 'TRANSACTION_UNAVAILABLE', 'A real database transaction is required for bank slip registration.');
    }
    if (shouldUsePostgres()) {
      return await registerBankSlipPostgres(tx, caller, tenantId, cleanRef, depositorName, input);
    }
    return await registerBankSlipMemory(caller, tenantId, cleanRef, depositorName, input);
  }, { secrets: options?.secrets, createPoolFn: options?.createPoolFn });
}
