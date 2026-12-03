import { getAuthHeaders } from './catalogService';

async function parseJsonSafe(res: Response): Promise<any> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { error: 'INVALID_RESPONSE', message: `Server returned HTTP ${res.status}` };
  }
}

export interface RegisterBankSlipPayload {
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
  resourceType?: 'image' | 'raw';
  format?: string;
  originalFilename?: string;
  fileMimeType?: string;
}

export async function registerBankSlipApi(payload: RegisterBankSlipPayload) {
  const res = await fetch('/api/commercial/bank-slip', {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err: any = new Error(data?.message || data?.error || `HTTP ${res.status}`);
    err.code = data?.error;
    err.statusCode = res.status;
    throw err;
  }
  return data;
}

export async function fetchAuthoritativeOrderWithSlips(orderId: string) {
  const res = await fetch(`/api/commercial/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    headers: getAuthHeaders(),
    credentials: 'include'
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err: any = new Error(data?.message || data?.error || `HTTP ${res.status}`);
    err.code = data?.error;
    err.statusCode = res.status;
    throw err;
  }
  return data as {
    success: boolean;
    order: any;
    canonicalSlip: any;
    slips: any[];
    payment: any;
    auditEvents: any[];
  };
}

export async function saveReconciliationApi(payload: {
  orderId: string;
  referenceNo?: string;
  amountLkr?: number;
  bankName?: string;
  branchName?: string;
  depositDate?: string;
  statementMatchDate?: string;
  isStatementMatched: boolean;
  notes?: string;
}) {
  const res = await fetch('/api/commercial/admin/payment/save-reconciliation', {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err: any = new Error(data?.message || data?.error || `HTTP ${res.status}`);
    err.code = data?.error;
    err.statusCode = res.status;
    throw err;
  }
  return data;
}

export async function verifyBankPaymentApi(payload: {
  orderId: string;
  approvedAmountLkr?: number;
  requireDualApproval?: boolean;
  notes?: string;
}) {
  const res = await fetch('/api/commercial/admin/payment/verify', {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err: any = new Error(data?.message || data?.error || `HTTP ${res.status}`);
    err.code = data?.error;
    err.statusCode = res.status;
    throw err;
  }
  return data;
}

export async function rejectBankPaymentApi(payload: {
  orderId: string;
  rejectionReason: string;
}) {
  const res = await fetch('/api/commercial/admin/payment/reject', {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err: any = new Error(data?.message || data?.error || `HTTP ${res.status}`);
    err.code = data?.error;
    err.statusCode = res.status;
    throw err;
  }
  return data;
}

export async function toggleRetentionHoldApi(payload: {
  slipId: string;
  hold: boolean;
  reason?: string;
}) {
  const res = await fetch('/api/commercial/admin/payment/retention-hold', {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const data = await parseJsonSafe(res);
  if (!res.ok || !data?.success) {
    const err: any = new Error(data?.message || data?.error || `HTTP ${res.status}`);
    err.code = data?.error;
    err.statusCode = res.status;
    throw err;
  }
  return data;
}
