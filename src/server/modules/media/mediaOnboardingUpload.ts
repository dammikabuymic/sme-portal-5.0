import {
  getCloudinaryConfig,
  uploadAssetToCloudinary
} from '../../services/cloudinaryService';
import { validateSlipFileContent } from '../../services/bankSlipValidationService';

export async function handleOnboardingMediaUpload(c: any, params: {
  user: any;
  resolvedTenantId: string;
  onboardingStatus?: string;
  onboardingReason?: string;
  image: string;
  folder?: any;
  fileName?: any;
  purpose?: any;
}) {
  const { user, resolvedTenantId, onboardingStatus, onboardingReason, image, folder, fileName, purpose } = params;

  const isOnboardingUpload = purpose === 'onboarding_logo';
  if (!isOnboardingUpload) {
    return c.json({
      success: false,
      code: 'STORE_SETUP_REQUIRED',
      error: 'STORE_SETUP_REQUIRED',
      reason: onboardingReason,
      message: 'Store setup must be completed before uploading media or payment receipts.'
    }, 403);
  }

  // Only MerchantAdmin can perform onboarding media upload
  if (user.role !== 'MerchantAdmin') {
    return c.json({
      success: false,
      code: 'FORBIDDEN',
      error: 'FORBIDDEN',
      message: 'Only MerchantAdmin is permitted to upload onboarding assets.'
    }, 403);
  }

  // Must be currently in setup phase (PENDING_SETUP or IN_PROGRESS)
  if (onboardingStatus !== 'PENDING_SETUP' && onboardingStatus !== 'IN_PROGRESS') {
    return c.json({
      success: false,
      code: 'STORE_SETUP_REQUIRED',
      error: 'STORE_SETUP_REQUIRED',
      reason: onboardingReason,
      message: 'Store onboarding is not in progress.'
    }, 403);
  }

  // Storage-path ownership check
  const expectedFolder = `onboarding/${resolvedTenantId.toLowerCase()}/logo`;
  if (typeof folder === 'string') {
    if (folder.includes('..') || folder.includes('\\') || folder.includes('//')) {
      return c.json({
        success: false,
        code: 'INVALID_ONBOARDING_FOLDER',
        error: 'INVALID_ONBOARDING_FOLDER',
        message: 'Invalid folder path traversal.'
      }, 403);
    }
    const cleanFolder = folder.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
    if (cleanFolder !== expectedFolder) {
      return c.json({
        success: false,
        code: 'INVALID_ONBOARDING_FOLDER',
        error: 'INVALID_ONBOARDING_FOLDER',
        message: `Onboarding media must be targeted strictly to '${expectedFolder}'.`
      }, 403);
    }
  }

  // File validation: PNG or JPEG only, <= 2MB
  const validation = await validateSlipFileContent({
    dataUri: image,
    fileName: typeof fileName === 'string' ? fileName : undefined,
    allowSvg: false
  });
  if (!validation.valid) {
    return c.json(
      {
        success: false,
        code: validation.code || 'INVALID_FILE',
        error: validation.code || 'INVALID_FILE',
        message: validation.message || 'Invalid file upload.'
      },
      validation.statusCode as any
    );
  }

  if (validation.mimeType !== 'image/png' && validation.mimeType !== 'image/jpeg') {
    return c.json({
      success: false,
      code: 'UNSUPPORTED_ONBOARDING_MEDIA_TYPE',
      error: 'UNSUPPORTED_ONBOARDING_MEDIA_TYPE',
      message: 'Onboarding logo must be a PNG or JPEG image.'
    }, 400);
  }

  if ((validation.sizeBytes ?? 0) > 2 * 1024 * 1024) {
    return c.json({
      success: false,
      code: 'OVERSIZED_FILE',
      error: 'OVERSIZED_FILE',
      message: 'Onboarding logo exceeds the strict 2 MB limit.'
    }, 413);
  }

  const cloudCheck = getCloudinaryConfig(c.get('requestSecrets') || c.env);
  if (!cloudCheck.configured || !cloudCheck.config) {
    return c.json({
      error: 'CLOUDINARY_CREDENTIALS_MISSING',
      message: cloudCheck.reason || 'Cloudinary credentials missing.'
    }, 503);
  }

  let cloudResult;
  try {
    cloudResult = await uploadAssetToCloudinary(
      {
        dataUri: image,
        folder: expectedFolder,
        publicIdShort: 'logo',
        resourceType: 'image',
        format: validation.extension,
        byteLength: validation.sizeBytes
      },
      cloudCheck.config
    );
  } catch (uploadErr: any) {
    return c.json({
      error: 'CLOUDINARY_UPLOAD_FAILED',
      message: uploadErr?.message || 'Upload to Cloudinary failed.'
    }, 502);
  }

  return c.json({
    success: true,
    url: cloudResult.secure_url,
    public_id: cloudResult.public_id,
    resource_type: 'image',
    format: cloudResult.format,
    bytes: cloudResult.bytes,
    width: cloudResult.width || 800,
    height: cloudResult.height || 800,
    fileHash: validation.sha256Hash,
    originalFilename: typeof fileName === 'string' && fileName.trim() ? fileName.trim() : `logo.${validation.extension}`,
    fileMimeType: validation.mimeType
  }, 200);
}
