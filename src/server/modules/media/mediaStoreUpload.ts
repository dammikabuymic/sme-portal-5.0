import {
  buildCloudinaryAssetTarget,
  uploadAssetToCloudinary
} from '../../services/cloudinaryService';
import {
  validateSlipFileContent,
  verifyBankSlipUploadPreconditions
} from '../../services/bankSlipValidationService';
import {
  createPendingUpload,
  markPendingUploadUploaded,
  markPendingUploadFailed,
  compensateFailedUploadPersistence
} from '../../services/bankSlipService';

const NON_CUSTOMER_ADMIN_ROLES = new Set([
  'MerchantAdmin',
  'StoreManager',
  'Finance',
  'Staff'
]);

export function isStaffOrAdminUser(user: any): boolean {
  if (!user || !user.role) return false;
  return NON_CUSTOMER_ADMIN_ROLES.has(String(user.role).trim());
}

export async function handleStandardStoreMediaUpload(c: any, params: {
  user: any;
  resolvedTenantId: string;
  image: string;
  folder?: any;
  fileName?: any;
  orderId?: any;
  destinationAccountId?: any;
  purpose?: any;
}) {
  const { user, resolvedTenantId, image, folder, fileName, orderId, destinationAccountId, purpose } = params;

  if (purpose === 'onboarding_logo') {
    return c.json({
      success: false,
      code: 'ONBOARDING_ALREADY_COMPLETED',
      error: 'ONBOARDING_ALREADY_COMPLETED',
      message: 'Store onboarding is already completed. Please use standard store media upload.'
    }, 403);
  }

  if (typeof folder === 'string' && (folder.includes('..') || folder.includes('\\'))) {
    return c.json({ error: 'INVALID_FOLDER', message: 'Folder path contains invalid characters or traversal.' }, 403);
  }

  const cleanFolder = String(folder || 'bank_deposit_slips')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9_/-]/g, '-') || 'bank_deposit_slips';

  const isSlipUpload =
    purpose === 'bank_slip' ||
    cleanFolder.includes('slip') ||
    cleanFolder.includes('receipt');

  // Enforce Staff/Admin privileges for catalog, banner, or CMS media uploads
  if (!isSlipUpload && !isStaffOrAdminUser(user)) {
    return c.json({
      error: 'FORBIDDEN',
      message: 'Staff or Administrator permissions are required for store media uploads.'
    }, 403);
  }

  // 1. Validate magic bytes, MIME & extension parity, <= 5MB limit, non-empty buffer
  const validation = await validateSlipFileContent({
    dataUri: image,
    fileName: typeof fileName === 'string' ? fileName : undefined,
    allowSvg: !isSlipUpload
  });
  if (!validation.valid) {
    return c.json(
      { error: validation.code || 'INVALID_FILE', message: validation.message || 'Invalid file upload.' },
      validation.statusCode as any
    );
  }

  // 2. Verify DB & Cloudinary preconditions BEFORE writing to Cloudinary
  const callerId = String(user.id || user.email);
  const precond = await verifyBankSlipUploadPreconditions({
    userId: callerId,
    userEmail: user.email,
    userRole: user.role,
    orderId: typeof orderId === 'string' ? orderId : undefined,
    destinationAccountId: typeof destinationAccountId === 'string' ? destinationAccountId : undefined,
    tenantId: resolvedTenantId,
    purpose: isSlipUpload ? 'bank_slip' : 'media',
    contextEnv: c.get('requestSecrets') || c.env
  });
  if (!precond.ok || !precond.cloudConfig) {
    return c.json(
      { error: precond.code || 'UPLOAD_PRECONDITION_FAILED', message: precond.message || 'Upload preconditions failed.' },
      precond.statusCode as any
    );
  }

  // 3. Build deterministic resource target (forces resource_type='raw' & .pdf suffix for PDFs)
  const isPdf = validation.resourceType === 'raw' || validation.mimeType === 'application/pdf';
  const target = buildCloudinaryAssetTarget(
    cleanFolder,
    isPdf,
    isSlipUpload ? 'slip' : 'media'
  );

  // 4. Phase-1: Record PENDING upload in PostgreSQL/store
  let pendingUploadId: string | null = null;
  if (isSlipUpload) {
    try {
      const pending = await createPendingUpload({
        userId: callerId,
        orderId: precond.order?.id || (typeof orderId === 'string' ? orderId : null),
        cloudinaryPublicId: target.fullPublicId,
        resourceType: target.resourceType,
        folder: target.folder,
        tenantId: resolvedTenantId
      });
      pendingUploadId = pending.id;
    } catch (dbErr: any) {
      return c.json(
        { error: dbErr.code || 'PENDING_UPLOAD_DB_ERROR', message: dbErr.message },
        (dbErr.statusCode || 503) as any
      );
    }
  }

  // 5. Upload asset to Cloudinary REST API
  let cloudResult;
  try {
    cloudResult = await uploadAssetToCloudinary(
      {
        dataUri: image,
        folder: target.folder,
        publicIdShort: target.publicIdShort,
        resourceType: target.resourceType,
        format: validation.extension,
        byteLength: validation.sizeBytes
      },
      precond.cloudConfig
    );
  } catch (uploadErr: any) {
    if (pendingUploadId) {
      await markPendingUploadFailed(pendingUploadId, uploadErr?.message || 'Cloudinary upload failed');
    }
    return c.json(
      { error: 'CLOUDINARY_UPLOAD_FAILED', message: uploadErr?.message || 'Upload to Cloudinary failed.' },
      502
    );
  }

  // 6. Phase-2: Finalize pending_uploads = UPLOADED with compensation cleanup on DB failure
  if (pendingUploadId) {
    try {
      await markPendingUploadUploaded({
        uploadId: pendingUploadId,
        cloudinaryUrl: cloudResult.secure_url,
        cloudinaryPublicId: cloudResult.public_id,
        resourceType: cloudResult.resource_type
      });
    } catch (dbErr: any) {
      await compensateFailedUploadPersistence({
        uploadId: pendingUploadId,
        publicId: cloudResult.public_id,
        resourceType: cloudResult.resource_type,
        cloudConfig: precond.cloudConfig,
        errorMessage: dbErr?.message || 'Phase-2 persistence error'
      });
      return c.json(
        {
          error: 'UPLOAD_PERSISTENCE_FAILED',
          message: 'Upload succeeded externally but failed to finalize locally; temporary asset cleaned up.'
        },
        500
      );
    }
  }

  return c.json({
    success: true,
    url: cloudResult.secure_url,
    public_id: cloudResult.public_id,
    uploadId: pendingUploadId,
    resource_type: cloudResult.resource_type,
    format: cloudResult.format,
    bytes: cloudResult.bytes,
    width: cloudResult.width || 800,
    height: cloudResult.height || 1000,
    fileHash: validation.sha256Hash,
    originalFilename:
      typeof fileName === 'string' && fileName.trim()
        ? fileName.trim()
        : isPdf
          ? 'receipt.pdf'
          : `receipt.${validation.extension || 'png'}`,
    fileMimeType: validation.mimeType
  }, 200);
}
