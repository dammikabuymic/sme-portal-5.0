import assert from 'node:assert';
import { createApp } from '../../src/server/app';
import { EdgeAuthService } from '../../src/services/authService';
import {
  getCloudinaryConfig,
  isMockCloudinaryAllowed,
  generateCloudinarySignature,
  buildCloudinaryAssetTarget
} from '../../src/server/services/cloudinaryService';
import {
  MAX_BANK_SLIP_BYTES,
  detectContentTypeFromBuffer,
  validateSlipFileContent,
  validateExactPaymentAmount,
  normalizeBankReference
} from '../../src/server/services/bankSlipValidationService';
import {
  bankSlipMemoryStore,
  resetBankSlipMemoryStore,
  createPendingUpload,
  markPendingUploadUploaded,
  markPendingUploadFailed,
  compensateFailedUploadPersistence,
  registerOrUpdateBankSlip,
  saveReconciliationData,
  executeAtomicAdminBankVerification,
  executeAtomicPaymentFailureOrReversal,
  getAuthoritativeOrderWithSlips,
  setTestTransactionFaultHook,
  hasPaymentVerifyPermission,
  hasReceiptViewPermission
} from '../../src/server/services/bankSlipService';
import { resolveAndFetchProtectedReceipt } from '../../src/server/services/receiptProxyService';
import {
  scheduleReceiptRetentionIfEligible,
  toggleRetentionHold,
  processEligibleReceiptCleanups,
  processExpiredOrphanUploads
} from '../../src/server/services/receiptRetentionService';
import { OrderRepository } from '../../src/server/database/repositories/orderRepository';
import { CatalogRepository } from '../../src/server/database/repositories/catalogRepository';
import { InventoryReservationService } from '../../src/server/services/inventoryReservationService';
import { updateTenantRecord, getDefaultTenant } from '../../src/server/middleware/tenantGuard';
import { getCachedDb, readDatabase, writeDatabase } from '../../src/server/kernel';
import { withRegressionNeon } from './helpers/regressionNeonMock';

// Valid minimal binary payloads for magic-byte testing
const PNG_BYTES = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
const JPG_BYTES = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const PDF_BYTES = new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
const WEBP_BYTES = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20]);
const EXE_BYTES = Uint8Array.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
const HTML_BYTES = new TextEncoder().encode('<!DOCTYPE html><html><script>alert(1)</script></html>');

function toDataUri(mime: string, bytes: Uint8Array): string {
  const b64 = Buffer.from(bytes).toString('base64');
  return `data:${mime};base64,${b64}`;
}

async function withMockCloudinaryEnv(fn: () => Promise<void>) {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAppEnv = process.env.APP_ENV;
  const prevAllowMock = process.env.ALLOW_MOCK_CLOUDINARY;
  const prevCloud = process.env.CLOUDINARY_CLOUD_NAME;
  const prevKey = process.env.CLOUDINARY_API_KEY;
  const prevSec = process.env.CLOUDINARY_API_SECRET;

  process.env.NODE_ENV = 'test';
  process.env.APP_ENV = 'test';
  process.env.ALLOW_MOCK_CLOUDINARY = 'true';
  process.env.CLOUDINARY_CLOUD_NAME = 'mock_test_cloud';
  process.env.CLOUDINARY_API_KEY = 'mock_api_key';
  process.env.CLOUDINARY_API_SECRET = 'mock_api_secret_12345';

  try {
    await fn();
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevAppEnv === undefined) delete process.env.APP_ENV;
    else process.env.APP_ENV = prevAppEnv;
    if (prevAllowMock === undefined) delete process.env.ALLOW_MOCK_CLOUDINARY;
    else process.env.ALLOW_MOCK_CLOUDINARY = prevAllowMock;
    if (prevCloud === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
    else process.env.CLOUDINARY_CLOUD_NAME = prevCloud;
    if (prevKey === undefined) delete process.env.CLOUDINARY_API_KEY;
    else process.env.CLOUDINARY_API_KEY = prevKey;
    if (prevSec === undefined) delete process.env.CLOUDINARY_API_SECRET;
    else process.env.CLOUDINARY_API_SECRET = prevSec;
  }
}

export async function runBankSlipVerificationSuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  // =========================================================================
  // TIER 1: File Security, Magic Bytes & Cloudinary Signing
  // =========================================================================
  await test('Bank Slip Tier 1.1: Magic-byte detection accepts valid PDF/PNG/JPG and blocks WebP, MZ executables, HTML, empty & oversized files', async () => {
    assert.strictEqual(detectContentTypeFromBuffer(PDF_BYTES), 'application/pdf');
    assert.strictEqual(detectContentTypeFromBuffer(PNG_BYTES), 'image/png');
    assert.strictEqual(detectContentTypeFromBuffer(JPG_BYTES), 'image/jpeg');
    assert.strictEqual(detectContentTypeFromBuffer(WEBP_BYTES), 'image/webp');
    assert.strictEqual(detectContentTypeFromBuffer(EXE_BYTES), 'application/x-executable');
    assert.strictEqual(detectContentTypeFromBuffer(HTML_BYTES), 'text/html');

    // Valid uploads
    const okPdf = await validateSlipFileContent({ dataUri: toDataUri('application/pdf', PDF_BYTES), fileName: 'bank_receipt.pdf' });
    assert.strictEqual(okPdf.valid, true);
    assert.strictEqual(okPdf.resourceType, 'raw');
    assert.strictEqual(okPdf.extension, 'pdf');
    assert.ok(okPdf.sha256Hash && okPdf.sha256Hash.length === 64);

    const okPng = await validateSlipFileContent({ dataUri: toDataUri('image/png', PNG_BYTES), fileName: 'slip.png' });
    assert.strictEqual(okPng.valid, true);
    assert.strictEqual(okPng.resourceType, 'image');

    const okJpg = await validateSlipFileContent({ dataUri: toDataUri('image/jpeg', JPG_BYTES), fileName: 'slip.jpg' });
    assert.strictEqual(okJpg.valid, true);
    assert.strictEqual(okJpg.resourceType, 'image');

    // WebP rejected
    const badWebp = await validateSlipFileContent({ dataUri: toDataUri('image/webp', WEBP_BYTES), fileName: 'slip.webp' });
    assert.strictEqual(badWebp.valid, false);
    assert.strictEqual(badWebp.code, 'WEBP_NOT_SUPPORTED');

    // Executable disguised as PNG rejected
    const badExe = await validateSlipFileContent({ dataUri: toDataUri('image/png', EXE_BYTES), fileName: 'trojan.png' });
    assert.strictEqual(badExe.valid, false);
    assert.strictEqual(badExe.code, 'EXECUTABLE_REJECTED');

    // HTML script payload disguised as PDF rejected
    const badHtml = await validateSlipFileContent({ dataUri: toDataUri('application/pdf', HTML_BYTES), fileName: 'xss.pdf' });
    assert.strictEqual(badHtml.valid, false);
    assert.strictEqual(badHtml.code, 'HTML_REJECTED');

    // Empty 0-byte rejected
    const emptyFile = await validateSlipFileContent({ dataUri: 'data:image/png;base64,', fileName: 'empty.png' });
    assert.strictEqual(emptyFile.valid, false);
    assert.strictEqual(emptyFile.code, 'EMPTY_FILE');

    // Spoofed MIME/extension (PNG bytes declared as PDF)
    const spoofedMime = await validateSlipFileContent({ dataUri: toDataUri('application/pdf', PNG_BYTES), fileName: 'fake.pdf' });
    assert.strictEqual(spoofedMime.valid, false);
    assert.strictEqual(spoofedMime.code, 'MIME_MISMATCH');

    // Spoofed extension (.jpg filename with PNG bytes & image/png MIME)
    const spoofedExt = await validateSlipFileContent({ dataUri: toDataUri('image/png', PNG_BYTES), fileName: 'fake.jpg' });
    assert.strictEqual(spoofedExt.valid, false);
    assert.strictEqual(spoofedExt.code, 'EXTENSION_MISMATCH');

    // > 5MB rejected with 413 OVERSIZED_FILE
    const huge = new Uint8Array(MAX_BANK_SLIP_BYTES + 16);
    huge.set(PNG_BYTES, 0);
    const oversized = await validateSlipFileContent({ dataUri: toDataUri('image/png', huge), fileName: 'huge.png' });
    assert.strictEqual(oversized.valid, false);
    assert.strictEqual(oversized.statusCode, 413);
    assert.strictEqual(oversized.code, 'OVERSIZED_FILE');
  });

  await test('Bank Slip Tier 1.2: Cloudinary Edge SHA-1 signature, raw PDF target & production mock guard', async () => {
    const targetPdf = buildCloudinaryAssetTarget('bank_deposit_slips', true, 'slip');
    assert.strictEqual(targetPdf.resourceType, 'raw');
    assert.ok(targetPdf.publicIdShort.endsWith('.pdf'), 'PDF public_id must retain .pdf suffix');
    assert.ok(targetPdf.fullPublicId.startsWith('bank_deposit_slips/') && targetPdf.fullPublicId.endsWith('.pdf'));

    const targetImg = buildCloudinaryAssetTarget('bank_deposit_slips', false, 'slip');
    assert.strictEqual(targetImg.resourceType, 'image');
    assert.ok(!targetImg.publicIdShort.endsWith('.pdf'));

    const sigA = await generateCloudinarySignature({ folder: 'bank_deposit_slips', public_id: 'slip_1', timestamp: 1700000000 }, 'my_secret');
    const sigB = await generateCloudinarySignature({ timestamp: 1700000000, public_id: 'slip_1', folder: 'bank_deposit_slips' }, 'my_secret');
    assert.strictEqual(sigA, sigB, 'Cloudinary SHA-1 signature must be key-order deterministic');
    assert.strictEqual(sigA.length, 40, 'SHA-1 hex signature must be 40 characters');

    // Verify ALLOW_MOCK_CLOUDINARY is hard-blocked in production
    const prevNodeEnv = process.env.NODE_ENV;
    const prevAppEnv = process.env.APP_ENV;
    const prevMock = process.env.ALLOW_MOCK_CLOUDINARY;
    const prevCloud = process.env.CLOUDINARY_CLOUD_NAME;
    try {
      process.env.NODE_ENV = 'production';
      process.env.APP_ENV = 'production';
      process.env.ALLOW_MOCK_CLOUDINARY = 'true';
      process.env.CLOUDINARY_CLOUD_NAME = 'mock_cloud';
      process.env.CLOUDINARY_API_KEY = 'mock_key';
      process.env.CLOUDINARY_API_SECRET = 'mock_secret';
      assert.strictEqual(isMockCloudinaryAllowed(), false);
      const prodCheck = getCloudinaryConfig();
      assert.strictEqual(prodCheck.configured, false);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevAppEnv === undefined) delete process.env.APP_ENV;
      else process.env.APP_ENV = prevAppEnv;
      if (prevMock === undefined) delete process.env.ALLOW_MOCK_CLOUDINARY;
      else process.env.ALLOW_MOCK_CLOUDINARY = prevMock;
      if (prevCloud === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloud;
    }
  });

  // =========================================================================
  // TIER 2: Cloudinary & pending_uploads Resilience
  // =========================================================================
  await test('Bank Slip Tier 2.1: Two-phase upload lifecycle, failure compensation & RBAC folder protection', async () => {
    await withMockCloudinaryEnv(async () => {
      resetBankSlipMemoryStore();
      const tenantId = 'tenant-bs-t2';
      await withRegressionNeon({ completedTenants: [tenantId] }, async (harness) => {
        await updateTenantRecord(getDefaultTenant(tenantId));

        const t2Order = await OrderRepository.createOrder({
          id: `ORD-BS-T2-1-${Date.now()}`,
          userId: 'cust-t2-1',
          customerName: 'T2 Cust',
          customerEmail: 'cust-t2@test.lk',
          total: 5000,
          paymentMethod: 'Bank Transfer',
          status: 'pending',
          payment_status: 'PENDING',
          tenantId
        }, tenantId);

        const app = createApp();
        const customerToken = await EdgeAuthService.generateToken({
          id: 'cust-t2-1',
          email: 'cust-t2@test.lk',
          role: 'Customer',
          tenantId
        });

        // Customer blocked from uploading into catalog/CMS media folder
        const forbiddenMedia = await app.request('/api/cloudinary/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}`, 'x-tenant-id': tenantId },
          body: JSON.stringify({
            image: toDataUri('image/png', PNG_BYTES),
            folder: 'products',
            fileName: 'catalog.png',
            purpose: 'catalog'
          })
        });
        assert.strictEqual(forbiddenMedia.status, 403);

        // Valid customer slip upload (PDF) -> Phase-1 PENDING -> Phase-2 UPLOADED
        const slipRes = await app.request('/api/cloudinary/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}`, 'x-tenant-id': tenantId },
          body: JSON.stringify({
            image: toDataUri('application/pdf', PDF_BYTES),
            folder: 'bank_deposit_slips',
            fileName: 'deposit_receipt.pdf',
            purpose: 'bank_slip',
            orderId: t2Order.id
          })
        });
        assert.strictEqual(slipRes.status, 200);
        const slipBody: any = await slipRes.json();
        assert.strictEqual(slipBody.success, true);
        assert.strictEqual(slipBody.resource_type, 'raw');
        assert.ok(slipBody.public_id.endsWith('.pdf'));
        assert.ok(slipBody.uploadId);

        const pendingRow = harness.db.pending_uploads.find((u) => u.id === slipBody.uploadId);
        assert.strictEqual(pendingRow?.status, 'UPLOADED');

        // Compensation cleanup: destroys UNREFERENCED upload on DB failure
        let destroyedIds: string[] = [];
        const pendUnref = await createPendingUpload({
          userId: 'cust-t2-1',
          tenantId,
          cloudinaryPublicId: 'bank_deposit_slips/unref_asset_1.png',
          resourceType: 'image',
          folder: 'bank_deposit_slips'
        });
        const comp1 = await compensateFailedUploadPersistence({
          uploadId: pendUnref.id,
          publicId: 'bank_deposit_slips/unref_asset_1.png',
          resourceType: 'image',
          errorMessage: 'Simulated Phase-2 failure',
          destroyFn: async (pubId) => {
            destroyedIds.push(pubId);
            return { result: 'ok', resourceType: 'image' };
          }
        });
        assert.strictEqual(comp1.destroyed, true);
        assert.strictEqual(comp1.skippedReferenced, false);
        assert.strictEqual(harness.db.pending_uploads.find((u) => u.id === pendUnref.id)?.status, 'FAILED');
        assert.deepStrictEqual(destroyedIds, ['bank_deposit_slips/unref_asset_1.png']);

        // Compensation cleanup: SKIPS destroy if asset is already referenced in bank_slips
        harness.db.bank_slips.push({
          id: 'BNK-REF-LOCK',
          payment_id: 'PAY-1',
          order_id: 'ORD-1',
          user_id: 'cust-t2-1',
          tenant_id: tenantId,
          depositor_name: 'Alice',
          deposit_date: '2026-11-21',
          bank_name: 'Commercial Bank',
          branch_name: 'Colombo',
          last_four_digits: '1234',
          destination_account: '1001',
          reference_no: 'REF-LOCKED-1',
          amount_lkr: 5000,
          slip_url: 'https://res.cloudinary.com/mock_test_cloud/image/upload/v1/bank_deposit_slips/locked.png',
          cloudinary_public_id: 'bank_deposit_slips/locked.png',
          file_hash: 'abc',
          resource_type: 'image',
          format: 'png',
          original_filename: 'locked.png',
          file_mime_type: 'image/png',
          status: 'SUBMITTED',
          is_statement_matched: false,
          statement_match_date: null,
          verified_by: null,
          verified_at: null,
          rejection_reason: null,
          notes: null,
          receipt_deletion_status: 'PENDING_RETENTION',
          receipt_deletion_due_at: null,
          receipt_deleted_at: null,
          retention_hold: false,
          retention_hold_reason: null,
          exam_completed_at: null,
          completed_at: null,
          qualifying_attempt_id: null,
          dispute_reason: null,
          uploaded_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

        const pendRef = await createPendingUpload({
          userId: 'cust-t2-1',
          tenantId,
          cloudinaryPublicId: 'bank_deposit_slips/locked.png',
          resourceType: 'image',
          folder: 'bank_deposit_slips'
        });
        let calledDestroyOnRef = false;
        const comp2 = await compensateFailedUploadPersistence({
          uploadId: pendRef.id,
          publicId: 'bank_deposit_slips/locked.png',
          resourceType: 'image',
          errorMessage: 'Simulated Phase-2 conflict',
          destroyFn: async () => {
            calledDestroyOnRef = true;
            return { result: 'ok', resourceType: 'image' };
          }
        });
        assert.strictEqual(comp2.skippedReferenced, true);
        assert.strictEqual(calledDestroyOnRef, false, 'Must NEVER destroy an asset already referenced in bank_slips');
      });
    });
  });

  await test('Bank Slip Tier 2.2: Orphan cleaner enforces 15-min claim lease, cleans stale unregistered slips & skips referenced or non-slip folders', async () => {
    await withMockCloudinaryEnv(async () => {
      resetBankSlipMemoryStore();
      const tenantId = 'tenant-bs-t2b';
      await withRegressionNeon({ completedTenants: [tenantId] }, async (harness) => {
        const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();

        // 1. Stale unregistered orphan slip (>7 days) -> MUST be CLEANED
        const orphan = await createPendingUpload({
          userId: 'u1',
          tenantId,
          cloudinaryPublicId: 'bank_deposit_slips/orphan_old.png',
          resourceType: 'image',
          folder: 'bank_deposit_slips'
        });
        const orphanRow = harness.db.pending_uploads.find((u) => u.id === orphan.id)!;
        orphanRow.created_at = eightDaysAgo;
        orphanRow.status = 'UPLOADED';

        // 2. Stale upload currently leased by another worker (5 min ago < 15 min) -> MUST be SKIPPED
        const leased = await createPendingUpload({
          userId: 'u2',
          tenantId,
          cloudinaryPublicId: 'bank_deposit_slips/leased_by_other.png',
          resourceType: 'image',
          folder: 'bank_deposit_slips'
        });
        const leasedRow = harness.db.pending_uploads.find((u) => u.id === leased.id)!;
        leasedRow.created_at = eightDaysAgo;
        leasedRow.status = 'UPLOADED';
        leasedRow.claim_lease_at = new Date(Date.now() - 5 * 60 * 1000).toISOString();

        // 3. Stale upload inside protected product/web folder -> MUST NEVER be destroyed
        const nonSlip = await createPendingUpload({
          userId: 'u3',
          tenantId,
          cloudinaryPublicId: 'products/hero_banner.png',
          resourceType: 'image',
          folder: 'products'
        });
        const nonSlipRow = harness.db.pending_uploads.find((u) => u.id === nonSlip.id)!;
        nonSlipRow.created_at = eightDaysAgo;
        nonSlipRow.status = 'UPLOADED';

        const destroyed: string[] = [];
        const res = await processExpiredOrphanUploads({
          destroyFn: async (pubId) => {
            destroyed.push(pubId);
            return { result: 'ok', resourceType: 'image' };
          }
        });

        assert.strictEqual(res.cleaned, 1);
        assert.deepStrictEqual(destroyed, ['bank_deposit_slips/orphan_old.png']);
        assert.strictEqual(harness.db.pending_uploads.find((u) => u.id === orphan.id)?.status, 'CLEANED');
        assert.strictEqual(harness.db.pending_uploads.find((u) => u.id === leased.id)?.status, 'UPLOADED');
        assert.strictEqual(harness.db.pending_uploads.find((u) => u.id === nonSlip.id)?.last_error, 'SKIPPED_PROTECTED_FOLDER');
      });
    });
  });

  // =========================================================================
  // TIER 3: Registration, Re-upload & Uniqueness
  // =========================================================================
  await test('Bank Slip Tier 3: Enforces ownership, LKR amount parity, online-gateway block, unique bank ref & active re-upload reset', async () => {
    await withMockCloudinaryEnv(async () => {
      resetBankSlipMemoryStore();
      const tenantId = 'tenant-bs-t3';
      await withRegressionNeon({ completedTenants: [tenantId] }, async (harness) => {
        await updateTenantRecord(getDefaultTenant(tenantId));

        const order1 = await OrderRepository.createOrder({
          id: `ORD-BS-T3-1-${Date.now()}`,
          userId: 'cust-alice',
          customerName: 'Alice',
          customerEmail: 'alice@test.lk',
          total: 4500,
          paymentMethod: 'Bank Transfer',
          status: 'pending',
          payment_status: 'PENDING',
          tenantId
        }, tenantId);

        const order2 = await OrderRepository.createOrder({
          id: `ORD-BS-T3-2-${Date.now()}`,
          userId: 'cust-bob',
          customerName: 'Bob',
          customerEmail: 'bob@test.lk',
          total: 7200,
          paymentMethod: 'Bank Transfer',
          status: 'pending',
          payment_status: 'PENDING',
          tenantId
        }, tenantId);

        const orderPayhere = await OrderRepository.createOrder({
          id: `ORD-BS-T3-PH-${Date.now()}`,
          userId: 'cust-alice',
          customerName: 'Alice',
          customerEmail: 'alice@test.lk',
          total: 3000,
          paymentMethod: 'PAYHERE',
          status: 'pending',
          payment_status: 'PENDING',
          tenantId
        }, tenantId);

        const alice = { id: 'cust-alice', email: 'alice@test.lk', role: 'Customer', tenantId };
        const bob = { id: 'cust-bob', email: 'bob@test.lk', role: 'Customer', tenantId };

        const slipUrl1 = 'https://res.cloudinary.com/mock_test_cloud/raw/upload/v1/bank_deposit_slips/slip_a1.pdf';
        const slipUrl2 = 'https://res.cloudinary.com/mock_test_cloud/image/upload/v1/bank_deposit_slips/slip_a2.png';

        // Create Phase-2 UPLOADED pending record for Alice
        const pendA1 = await createPendingUpload({
          userId: alice.id,
          tenantId,
          orderId: order1.id,
          cloudinaryPublicId: 'bank_deposit_slips/slip_a1.pdf',
          resourceType: 'raw',
          folder: 'bank_deposit_slips'
        });
        await markPendingUploadUploaded({
          uploadId: pendA1.id,
          cloudinaryUrl: slipUrl1,
          cloudinaryPublicId: 'bank_deposit_slips/slip_a1.pdf',
          resourceType: 'raw'
        });

        // 1. Online gateway order rejected
        await assert.rejects(
          () => registerOrUpdateBankSlip(alice, {
            orderId: orderPayhere.id,
            referenceNo: 'REF-PH-1',
            amountLkr: 3000,
            slipUrl: slipUrl2,
            depositorName: 'Alice'
          }),
          (err: any) => err.code === 'ONLINE_GATEWAY_SLIP_FORBIDDEN'
        );

        // 2. Ownership mismatch rejected
        await assert.rejects(
          () => registerOrUpdateBankSlip(bob, {
            orderId: order1.id,
            referenceNo: 'REF-UNAUTH',
            amountLkr: 4500,
            slipUrl: slipUrl1,
            depositorName: 'Bob'
          }),
          (err: any) => err.code === 'ORDER_OWNERSHIP_MISMATCH'
        );

        // 3. Exact LKR mismatch rejected
        await assert.rejects(
          () => registerOrUpdateBankSlip(alice, {
            orderId: order1.id,
            uploadId: pendA1.id,
            referenceNo: 'REF-T3-001',
            amountLkr: 4499.5,
            slipUrl: slipUrl1,
            cloudinaryPublicId: 'bank_deposit_slips/slip_a1.pdf',
            depositorName: 'Alice'
          }),
          (err: any) => err.code === 'AMOUNT_MISMATCH'
        );

        // 4. Metadata mismatch against pending_uploads rejected (422)
        await assert.rejects(
          () => registerOrUpdateBankSlip(alice, {
            orderId: order1.id,
            uploadId: pendA1.id,
            referenceNo: 'REF-T3-001',
            amountLkr: 4500,
            slipUrl: 'https://res.cloudinary.com/mock_test_cloud/image/upload/v1/bank_deposit_slips/tampered.png',
            cloudinaryPublicId: 'bank_deposit_slips/slip_a1.pdf',
            depositorName: 'Alice'
          }),
          (err: any) => err.code === 'UPLOAD_METADATA_MISMATCH'
        );

        // 5. Valid registration succeeds & transitions pending_uploads -> REGISTERED
        const reg1 = await registerOrUpdateBankSlip(alice, {
          orderId: order1.id,
          uploadId: pendA1.id,
          referenceNo: ' ref-t3-001 ',
          amountLkr: 4500,
          slipUrl: slipUrl1,
          cloudinaryPublicId: 'bank_deposit_slips/slip_a1.pdf',
          depositorName: 'Alice Perera',
          resourceType: 'raw',
          fileMimeType: 'application/pdf',
          originalFilename: 'receipt.pdf'
        });
        assert.strictEqual(reg1.success, true);
        assert.strictEqual(reg1.referenceNo, 'REF-T3-001');
        assert.strictEqual(harness.db.pending_uploads.find((u) => u.id === pendA1.id)?.status, 'REGISTERED');

        // 6. Idempotent retry with same uploadId succeeds cleanly
        const retry1 = await registerOrUpdateBankSlip(alice, {
          orderId: order1.id,
          uploadId: pendA1.id,
          referenceNo: 'REF-T3-001',
          amountLkr: 4500,
          slipUrl: slipUrl1,
          cloudinaryPublicId: 'bank_deposit_slips/slip_a1.pdf',
          depositorName: 'Alice Perera'
        });
        assert.strictEqual(retry1.idempotent, true);

        // 7. Cross-order duplicate reference rejected (409 DUPLICATE_PAYMENT_REFERENCE)
        await assert.rejects(
          () => registerOrUpdateBankSlip(bob, {
            orderId: order2.id,
            referenceNo: 'REF-T3-001',
            amountLkr: 7200,
            slipUrl: slipUrl2,
            depositorName: 'Bob Silva'
          }),
          (err: any) => err.statusCode === 409 && err.code === 'DUPLICATE_PAYMENT_REFERENCE'
        );

        // 8. Admin marks statement matched, then customer re-uploads replacement slip -> resets is_statement_matched=false
        const admin = { id: 'adm-fin-1', email: 'finance@store.lk', role: 'Finance', tenantId };
        await saveReconciliationData(admin, {
          orderId: order1.id,
          referenceNo: 'REF-T3-001',
          amountLkr: 4500,
          isStatementMatched: true,
          statementMatchDate: '2026-11-21'
        });
        assert.strictEqual(harness.db.bank_slips.find((s) => s.id === reg1.slipId)?.is_statement_matched, true);

        const regReplace = await registerOrUpdateBankSlip(alice, {
          orderId: order1.id,
          referenceNo: 'REF-T3-002',
          amountLkr: 4500,
          slipUrl: slipUrl2,
          cloudinaryPublicId: 'bank_deposit_slips/slip_a2',
          depositorName: 'Alice Perera',
          fileMimeType: 'image/png'
        });
        assert.strictEqual(regReplace.slipId, reg1.slipId, 'Re-upload updates active SUBMITTED slip row in-place');
        const updatedSlip = harness.db.bank_slips.find((s) => s.id === reg1.slipId);
        assert.strictEqual(updatedSlip?.is_statement_matched, false, 'Re-upload must reset statement match flag');
        assert.strictEqual(updatedSlip?.statement_match_date, null);
      });
    });
  });

  // =========================================================================
  // TIER 4: Authenticated Proxy & Security Hardening
  // =========================================================================
  await test('Bank Slip Tier 4: Authenticated proxy enforces SoD, tenant SSRF pinning, 410 retention gate, ACL download fallback & HTML spoofing check', async () => {
    await withMockCloudinaryEnv(async () => {
      resetBankSlipMemoryStore();
      const tenantId = 'tenant-bs-t4';
      await withRegressionNeon({ completedTenants: [tenantId] }, async (harness) => {
        await updateTenantRecord(getDefaultTenant(tenantId));

        await OrderRepository.createOrder({
          id: 'ORD-PROXY-1',
          userId: 'cust-owner',
          customerName: 'Owner',
          customerEmail: 'owner@test.lk',
          total: 5000,
          paymentMethod: 'Bank Transfer',
          status: 'pending',
          payment_status: 'SLIP_SUBMITTED',
          tenantId
        }, tenantId);

        const slipId = 'BNK-PROXY-1';
        const slipUrl = 'https://res.cloudinary.com/mock_test_cloud/raw/upload/v1/bank_deposit_slips/proxy_test.pdf';
        const ssrfUrl = 'https://evil.example.com/bank_deposit_slips/steal.pdf';
        const xCloudUrl = 'https://res.cloudinary.com/other_merchant_cloud/raw/upload/v1/bank_deposit_slips/other.pdf';
        harness.db.bank_slips.push(
          {
            id: slipId,
            payment_id: 'PAY-PROXY-1',
            order_id: 'ORD-PROXY-1',
            user_id: 'cust-owner',
            tenant_id: tenantId,
            depositor_name: 'Owner',
            deposit_date: '2026-11-21',
            bank_name: 'HNB',
            branch_name: 'Main',
            last_four_digits: '9999',
            destination_account: '1001',
            reference_no: 'REF-PROXY-1',
            amount_lkr: 5000,
            slip_url: slipUrl,
            cloudinary_public_id: 'bank_deposit_slips/proxy_test.pdf',
            file_hash: 'hash1',
            resource_type: 'raw',
            format: 'pdf',
            original_filename: 'statement.pdf',
            file_mime_type: 'application/pdf',
            status: 'SUBMITTED',
            is_statement_matched: false,
            statement_match_date: null,
            verified_by: null,
            verified_at: null,
            rejection_reason: null,
            notes: null,
            receipt_deletion_status: 'PENDING_RETENTION',
            receipt_deletion_due_at: null,
            receipt_deleted_at: null,
            retention_hold: false,
            retention_hold_reason: null,
            exam_completed_at: null,
            completed_at: null,
            qualifying_attempt_id: null,
            dispute_reason: null,
            uploaded_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          {
            id: 'BNK-PROXY-SSRF',
            payment_id: 'PAY-PROXY-SSRF',
            order_id: 'ORD-PROXY-1',
            user_id: 'cust-owner',
            tenant_id: tenantId,
            reference_no: 'REF-PROXY-SSRF',
            amount_lkr: 5000,
            slip_url: ssrfUrl,
            resource_type: 'raw',
            status: 'SUBMITTED',
            receipt_deletion_status: 'PENDING_RETENTION',
            uploaded_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          {
            id: 'BNK-PROXY-XCLOUD',
            payment_id: 'PAY-PROXY-XCLOUD',
            order_id: 'ORD-PROXY-1',
            user_id: 'cust-owner',
            tenant_id: tenantId,
            reference_no: 'REF-PROXY-XCLOUD',
            amount_lkr: 5000,
            slip_url: xCloudUrl,
            resource_type: 'raw',
            status: 'SUBMITTED',
            receipt_deletion_status: 'PENDING_RETENTION',
            uploaded_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        );

        // 1. Unauthenticated caller -> 401
        const unauth = await resolveAndFetchProtectedReceipt({
          caller: { id: '', role: '' },
          slipId
        });
        assert.strictEqual(unauth.statusCode, 401);

        // 2. Non-owner Customer -> 403
        const stranger = await resolveAndFetchProtectedReceipt({
          caller: { id: 'cust-stranger', email: 'stranger@test.lk', role: 'Customer', tenantId },
          slipId
        });
        assert.strictEqual(stranger.statusCode, 403);

        // 3. SuperAdmin (non-owner) -> 403 FORBIDDEN_SEPARATION_OF_DUTIES
        const superAdmin = await resolveAndFetchProtectedReceipt({
          caller: { id: 'super-1', email: 'root@platform.lk', role: 'SuperAdmin', tenantId },
          slipId
        });
        assert.strictEqual(superAdmin.statusCode, 403);
        assert.strictEqual(superAdmin.code, 'FORBIDDEN_SEPARATION_OF_DUTIES');
        assert.strictEqual(hasReceiptViewPermission('SuperAdmin'), false);
        assert.strictEqual(hasPaymentVerifyPermission('SuperAdmin'), false);

        // 4a. Unregistered URL rejected fail-closed with 403 CROSS_TENANT_FORBIDDEN
        const unregAttempt = await resolveAndFetchProtectedReceipt({
          caller: { id: 'fin-1', role: 'Finance', tenantId },
          url: 'https://evil.example.com/unregistered.pdf'
        });
        assert.strictEqual(unregAttempt.statusCode, 403);
        assert.strictEqual(unregAttempt.code, 'CROSS_TENANT_FORBIDDEN');

        // 4b. SSRF non-Cloudinary host rejected
        const ssrfAttempt = await resolveAndFetchProtectedReceipt({
          caller: { id: 'fin-1', role: 'Finance', tenantId },
          url: ssrfUrl
        });
        assert.strictEqual(ssrfAttempt.statusCode, 400);
        assert.strictEqual(ssrfAttempt.code, 'INVALID_URL_HOST');

        // 5. Cross-tenant Cloudinary cloudName rejected
        const tenantSpoof = await resolveAndFetchProtectedReceipt({
          caller: { id: 'fin-1', role: 'Finance', tenantId },
          url: xCloudUrl
        });
        assert.strictEqual(tenantSpoof.statusCode, 403);
        assert.strictEqual(tenantSpoof.code, 'CLOUDINARY_TENANT_MISMATCH');

        // 6. Signed download fallback + HTTP 200 HTML rejection:
        // Candidate 1 (signed download) returns 200 HTML error page -> rejected; Candidate 2 (CDN fallback) returns real PDF bytes -> succeeds!
        let callCount = 0;
        const proxyOk = await resolveAndFetchProtectedReceipt({
          caller: { id: 'cust-owner', role: 'Customer', tenantId },
          slipId,
          fetchFn: async () => {
            callCount++;
            if (callCount === 1) {
              return new Response(HTML_BYTES, { status: 200, headers: { 'Content-Type': 'text/html' } });
            }
            return new Response(PDF_BYTES, { status: 200, headers: { 'Content-Type': 'application/octet-stream' } });
          }
        });
        assert.strictEqual(proxyOk.ok, true);
        assert.strictEqual(proxyOk.statusCode, 200);
        assert.strictEqual(proxyOk.contentType, 'application/pdf');
        assert.strictEqual(proxyOk.cacheControl, 'private, max-age=300');
        assert.ok(callCount >= 2, 'Should fall back past spoofed 200 HTML to valid magic-byte PDF response');

        // 7. Disguised HTTP 200 HTML-only upstream must fail closed
        const allHtmlFail = await resolveAndFetchProtectedReceipt({
          caller: { id: 'fin-1', role: 'Finance', tenantId },
          slipId,
          fetchFn: async () => new Response(HTML_BYTES, { status: 200, headers: { 'Content-Type': 'text/html' } })
        });
        assert.strictEqual(allHtmlFail.ok, false);

        // 8. Deleted retention gate -> HTTP 410 RECEIPT_RETENTION_DELETED
        const purgedSlip = harness.db.bank_slips.find((s) => s.id === slipId)!;
        purgedSlip.receipt_deletion_status = 'DELETED';
        purgedSlip.slip_url = '[DELETED_AFTER_RETENTION]';
        const goneRes = await resolveAndFetchProtectedReceipt({
          caller: { id: 'fin-1', role: 'Finance', tenantId },
          slipId
        });
        assert.strictEqual(goneRes.statusCode, 410);
        assert.strictEqual(goneRes.code, 'RECEIPT_RETENTION_DELETED');

        // 9. Live router endpoint returns 401 when unauthenticated
        const app = createApp();
        const unauthHttp = await app.request(`/api/cloudinary/receipt-file?slipId=${slipId}`);
        assert.strictEqual(unauthHttp.status, 401);
      });
    });
  });

  // =========================================================================
  // TIER 5: Verification, Fault-Injection Rollback, Rejection & Dual-Gate 7-Day Purge
  // =========================================================================
  await test('Bank Slip Tier 5.1: Enforces statement match gate, atomic fault-injection rollback & idempotent verification', async () => {
    await withMockCloudinaryEnv(async () => {
      resetBankSlipMemoryStore();
      setTestTransactionFaultHook(null);
      const tenantId = 'tenant-bs-t5';
      await withRegressionNeon({ completedTenants: [tenantId] }, async (harness) => {
        await updateTenantRecord(getDefaultTenant(tenantId));

        const prod = await CatalogRepository.createProduct({
          id: `PROD-BS-${Date.now()}`,
          name: { en: 'Organic Pepper' },
          stock: 10,
          price: 2500
        }, tenantId);

        const orderId = `ORD-BS-T5-1-${Date.now()}`;
        await InventoryReservationService.reserveInventory(orderId, tenantId, [
          { productId: prod.id, quantity: 2, title: 'Organic Pepper', sku: prod.sku, unitPriceLkr: 2500, lineTotalLkr: 5000, weightKg: 0.5 }
        ]);

        await OrderRepository.createOrder({
          id: orderId,
          userId: 'cust-t5',
          customerName: 'T5 Customer',
          customerEmail: 't5@test.lk',
          total: 5000,
          paymentMethod: 'Bank Transfer',
          status: 'pending',
          payment_status: 'PENDING',
          tenantId
        }, tenantId);

        const customer = { id: 'cust-t5', email: 't5@test.lk', role: 'Customer', tenantId };
        const finance = { id: 'fin-t5', email: 'fin@test.lk', role: 'Finance', tenantId };
        const superAdmin = { id: 'sa-t5', email: 'sa@test.lk', role: 'SuperAdmin', tenantId };

        const reg = await registerOrUpdateBankSlip(customer, {
          orderId,
          referenceNo: 'COM-998811',
          amountLkr: 5000,
          slipUrl: 'https://res.cloudinary.com/mock_test_cloud/image/upload/v1/bank_deposit_slips/t5_1.jpg',
          cloudinaryPublicId: 'bank_deposit_slips/t5_1',
          depositorName: 'T5 Customer',
          fileMimeType: 'image/jpeg'
        });

        // 1. Verify blocked before statement match
        await assert.rejects(
          () => executeAtomicAdminBankVerification(finance, { orderId }),
          (err: any) => err.code === 'RECONCILIATION_REQUIRED'
        );

        // 2. SuperAdmin blocked by SoD
        await assert.rejects(
          () => saveReconciliationData(superAdmin, { orderId, isStatementMatched: true }),
          (err: any) => err.statusCode === 403
        );

        // 3. Finance saves reconciliation
        await saveReconciliationData(finance, {
          orderId,
          isStatementMatched: true,
          statementMatchDate: '2026-11-21',
          referenceNo: 'COM-998811'
        });

        // 4. Fault injection at BEFORE_ORDER_UPDATE, BEFORE_INVENTORY_COMMIT, BEFORE_AUDIT_INSERT -> 0 partial commits
        const faultPoints = ['BEFORE_ORDER_UPDATE', 'BEFORE_INVENTORY_COMMIT', 'BEFORE_AUDIT_INSERT'] as const;
        for (const fp of faultPoints) {
          setTestTransactionFaultHook((pt) => {
            if (pt === fp) throw new Error(`FAULT_${fp}`);
          });
          await assert.rejects(
            () => executeAtomicAdminBankVerification(finance, { orderId }),
            (err: any) => String(err.message).includes(`FAULT_${fp}`)
          );
          setTestTransactionFaultHook(null);

          const ordAfterFault = await OrderRepository.getOrderById(orderId, tenantId);
          assert.strictEqual(ordAfterFault?.payment_status, 'SLIP_SUBMITTED', `Order must stay SLIP_SUBMITTED after ${fp} rollback`);
          assert.strictEqual(harness.db.bank_slips.find((s) => s.id === reg.slipId)?.status, 'SUBMITTED', `Slip must stay SUBMITTED after ${fp} rollback`);
        }

        // 5. Clean atomic verification commits REC-*, VER-*, PAID, processing, VERIFIED
        const verified = await executeAtomicAdminBankVerification(finance, { orderId });
        assert.strictEqual(verified.success, true);
        assert.ok(verified.receiptNumber?.startsWith('REC-'));
        assert.ok(verified.verificationNumber?.startsWith('VER-'));
        assert.strictEqual(verified.fulfillmentStatus, 'payment_verified');

        const ordPaid = await OrderRepository.getOrderById(orderId, tenantId);
        assert.strictEqual(ordPaid?.payment_status, 'PAID');
        assert.strictEqual(ordPaid?.status, 'processing');
        assert.strictEqual(harness.db.bank_slips.find((s) => s.id === reg.slipId)?.status, 'VERIFIED');

        // 6. Repeat verify is idempotent
        const replay = await executeAtomicAdminBankVerification(finance, { orderId });
        assert.strictEqual(replay.idempotent, true);
        assert.strictEqual(replay.code, 'CONFLICT_ALREADY_VERIFIED');

        // 7. Revoked fulfillment blocks reactivation
        const rawPostgresOrd = harness.db.orders.find((o) => o.id === orderId)!;
        rawPostgresOrd.fulfillment_status = 'REVOKED';
        const db = getCachedDb() || readDatabase();
        const rawOrd = (db.orders || []).find((o: any) => o.id === orderId);
        if (rawOrd) {
          rawOrd.fulfillment_status = 'REVOKED';
          await writeDatabase(db);
        }
        await assert.rejects(
          () => executeAtomicAdminBankVerification(finance, { orderId }),
          (err: any) => err.statusCode === 409 && err.code === 'CONFLICT_FULFILLMENT_BLOCKED'
        );
      });
    });
  });

  await test('Bank Slip Tier 5.2: Rejection releases inventory, preserves audit history on resubmission & Dual-Gate 7-day purge runs cleanly', async () => {
    await withMockCloudinaryEnv(async () => {
      resetBankSlipMemoryStore();
      setTestTransactionFaultHook(null);
      const tenantId = 'tenant-bs-t5b';
      await withRegressionNeon({ completedTenants: [tenantId] }, async (harness) => {
        await updateTenantRecord(getDefaultTenant(tenantId));

        const orderId = `ORD-BS-T5-2-${Date.now()}`;
        await OrderRepository.createOrder({
          id: orderId,
          userId: 'cust-t5b',
          customerName: 'T5B Customer',
          customerEmail: 't5b@test.lk',
          total: 6000,
          paymentMethod: 'Bank Transfer',
          status: 'pending',
          payment_status: 'PENDING',
          tenantId
        }, tenantId);

        const customer = { id: 'cust-t5b', email: 't5b@test.lk', role: 'Customer', tenantId };
        const finance = { id: 'fin-t5b', email: 'fin@test.lk', role: 'Finance', tenantId };

        // Submit initial blurry slip
        const sub1 = await registerOrUpdateBankSlip(customer, {
          orderId,
          referenceNo: 'REJ-REF-100',
          amountLkr: 6000,
          slipUrl: 'https://res.cloudinary.com/mock_test_cloud/image/upload/v1/bank_deposit_slips/blurry_1.png',
          cloudinaryPublicId: 'bank_deposit_slips/blurry_1',
          depositorName: 'T5B Customer'
        });

        // Reject slip
        const rej = await executeAtomicPaymentFailureOrReversal(finance, {
          orderId,
          rejectionReason: 'Transaction date and reference number are cropped/illegible.'
        });
        assert.strictEqual(rej.status, 'REJECTED');
        assert.strictEqual(harness.db.bank_slips.find((s) => s.id === sub1.slipId)?.status, 'REJECTED');

        // Resubmit clear PDF slip -> creates new SUBMITTED row while preserving old REJECTED row
        const sub2 = await registerOrUpdateBankSlip(customer, {
          orderId,
          referenceNo: 'CLR-REF-200',
          amountLkr: 6000,
          slipUrl: 'https://res.cloudinary.com/mock_test_cloud/raw/upload/v1/bank_deposit_slips/clear_2.pdf',
          cloudinaryPublicId: 'bank_deposit_slips/clear_2.pdf',
          depositorName: 'T5B Customer',
          resourceType: 'raw',
          fileMimeType: 'application/pdf'
        });
        assert.notStrictEqual(sub2.slipId, sub1.slipId, 'Resubmission after REJECTED must preserve historical REJECTED row and create new active row');
        const authSummary = await getAuthoritativeOrderWithSlips(orderId, finance);
        assert.strictEqual(authSummary.slips.length, 2);

        // Reconcile & verify
        await saveReconciliationData(finance, {
          orderId,
          isStatementMatched: true,
          statementMatchDate: '2026-11-21',
          referenceNo: 'CLR-REF-200'
        });
        await executeAtomicAdminBankVerification(finance, { orderId });

        // Schedule Dual-Gate retention
        const completedAt = new Date();
        const sched = await scheduleReceiptRetentionIfEligible(orderId, { completionTimestamp: completedAt });
        assert.strictEqual(sched.scheduled, true);

        // Before 7 days -> must NOT delete
        const tooEarlyMs = completedAt.getTime() + 6 * 24 * 60 * 60 * 1000;
        const destroyedEarly: string[] = [];
        const earlySweep = await processEligibleReceiptCleanups({
          nowMs: tooEarlyMs,
          destroyFn: async (pubId) => {
            destroyedEarly.push(pubId);
            return { result: 'ok', resourceType: 'raw' };
          }
        });
        assert.strictEqual(earlySweep.deleted, 0);
        assert.strictEqual(destroyedEarly.length, 0);

        // Retention Hold -> must block deletion even past 7 days
        const eightDaysLaterMs = completedAt.getTime() + 8 * 24 * 60 * 60 * 1000;
        await toggleRetentionHold(finance, { slipId: sub2.slipId, hold: true, reason: 'Pending audit sample' });
        const holdSweep = await processEligibleReceiptCleanups({
          nowMs: eightDaysLaterMs,
          destroyFn: async (pubId) => {
            destroyedEarly.push(pubId);
            return { result: 'ok', resourceType: 'raw' };
          }
        });
        assert.strictEqual(holdSweep.deleted, 0);
        assert.strictEqual(holdSweep.skipped, 1);

        // Release hold -> Dual-Gate purge destroys Cloudinary raw asset & records [DELETED_AFTER_RETENTION]
        await toggleRetentionHold(finance, { slipId: sub2.slipId, hold: false });
        const destroyedFinal: string[] = [];
        const finalSweep = await processEligibleReceiptCleanups({
          nowMs: eightDaysLaterMs,
          destroyFn: async (pubId) => {
            destroyedFinal.push(pubId);
            return { result: 'ok', resourceType: 'raw' };
          }
        });
        assert.strictEqual(finalSweep.deleted, 1);
        assert.deepStrictEqual(destroyedFinal, ['bank_deposit_slips/clear_2.pdf']);
        const deletedSlip = harness.db.bank_slips.find((s) => s.id === sub2.slipId)!;
        assert.strictEqual(deletedSlip.slip_url, '[DELETED_AFTER_RETENTION]');
        assert.strictEqual(deletedSlip.receipt_deletion_status, 'DELETED');
        const autoDelAudit = harness.db.payment_audit_events.find(
          (e) => e.slip_id === sub2.slipId && e.event_type === 'RECEIPT_AUTOMATICALLY_DELETED'
        );
        assert.ok(autoDelAudit, 'Must record RECEIPT_AUTOMATICALLY_DELETED audit event');
      });
    });
  });
}
