import { isProductionEnvironment } from '../core/environment';
import { createRequestSecrets } from '../core/secrets';

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface CloudinaryUploadResult {
  success: boolean;
  url: string;
  secure_url: string;
  public_id: string;
  resource_type: 'image' | 'raw';
  format: string;
  bytes: number;
  width?: number;
  height?: number;
  isMock?: boolean;
}

export function isMockCloudinaryAllowed(contextEnv?: Record<string, any> | null): boolean {
  const env = contextEnv ? createRequestSecrets(contextEnv) : createRequestSecrets();
  if (isProductionEnvironment(env)) return false;
  return env.ALLOW_MOCK_CLOUDINARY === 'true';
}

function isMockOrPlaceholder(val?: string | null): boolean {
  if (!val) return true;
  const v = val.trim().toLowerCase();
  if (!v) return true;
  return (
    v === 'mock' ||
    v === 'mock_cloud' ||
    v.startsWith('mock_') ||
    v === 'your_cloud_name' ||
    v === 'your_api_key' ||
    v === 'your_api_secret' ||
    v === 'changeme'
  );
}

/**
 * Resolves and validates Cloudinary configuration from request-scoped environment (or process.env fallback).
 * Rejects mock/placeholder credentials in production.
 */
export function getCloudinaryConfig(
  contextEnv?: Record<string, any> | null
): { configured: boolean; config?: CloudinaryConfig; reason?: string } {
  const env = contextEnv ? createRequestSecrets(contextEnv) : createRequestSecrets();
  const cloudName = (env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return {
      configured: false,
      reason: 'Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured.'
    };
  }

  if (isMockOrPlaceholder(cloudName) || isMockOrPlaceholder(apiKey) || isMockOrPlaceholder(apiSecret)) {
    if (!isMockCloudinaryAllowed(env)) {
      return {
        configured: false,
        reason: 'Mock or placeholder Cloudinary credentials are rejected when ALLOW_MOCK_CLOUDINARY is disabled or in production.'
      };
    }
  }

  return {
    configured: true,
    config: { cloudName, apiKey, apiSecret }
  };
}

/**
 * Zero-SDK Cross-Runtime Cloudinary SHA-1 Signature Function
 * Uses Web Crypto (globalThis.crypto.subtle) first, with dynamic node:crypto fallback.
 */
export async function generateCloudinarySignature(
  params: Record<string, string | number>,
  apiSecret: string
): Promise<string> {
  const sortedKeys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort();
  const serialized = sortedKeys.map((k) => `${k}=${params[k]}`).join('&') + apiSecret;

  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(serialized);
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-1', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  const nodeCryptoMod = 'node:crypto';
  const nodeCrypto = await import(/* @vite-ignore */ nodeCryptoMod);
  return nodeCrypto.createHash('sha1').update(serialized).digest('hex');
}

/**
 * Generates authoritative Cloudinary resourceType and publicId.
 * Mandatory PDF rule: force resource_type='raw' AND append .pdf extension on public_id
 * to avoid Cloudinary HTTP 401 image/PDF ACL restriction and missing raw extensions.
 */
export function buildCloudinaryAssetTarget(
  folder: string,
  isPdf: boolean,
  prefix: string = 'slip'
): {
  folder: string;
  resourceType: 'image' | 'raw';
  publicIdShort: string;
  fullPublicId: string;
} {
  const cleanFolder = (folder || 'bank_deposit_slips').trim().replace(/^\/+|\/+$/g, '') || 'bank_deposit_slips';
  const randBytes = new Uint8Array(4);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < randBytes.length; i++) randBytes[i] = Math.floor(Math.random() * 256);
  }
  const randomSlug = Array.from(randBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const resourceType: 'image' | 'raw' = isPdf ? 'raw' : 'image';
  const baseSlug = `${prefix}_${Date.now()}_${randomSlug}`;
  const publicIdShort = isPdf ? `${baseSlug}.pdf` : baseSlug;
  const fullPublicId = `${cleanFolder}/${publicIdShort}`;

  return {
    folder: cleanFolder,
    resourceType,
    publicIdShort,
    fullPublicId
  };
}

/**
 * Uploads Data URI or Blob directly to Cloudinary REST API using Web Crypto SHA-1 signature.
 */
export async function uploadAssetToCloudinary(
  params: {
    dataUri: string;
    folder: string;
    publicIdShort: string;
    resourceType: 'image' | 'raw';
    format?: string;
    byteLength?: number;
  },
  cloudConfig: CloudinaryConfig
): Promise<CloudinaryUploadResult> {
  if (isMockCloudinaryAllowed() && isMockOrPlaceholder(cloudConfig.cloudName)) {
    const ext = params.format || (params.resourceType === 'raw' ? 'pdf' : 'png');
    const fullId = `${params.folder}/${params.publicIdShort}`;
    const mockUrl = `https://res.cloudinary.com/${cloudConfig.cloudName}/${params.resourceType}/upload/v1/${fullId}${params.resourceType === 'image' ? `.${ext}` : ''}`;
    return {
      success: true,
      url: mockUrl,
      secure_url: mockUrl,
      public_id: fullId,
      resource_type: params.resourceType,
      format: ext,
      bytes: params.byteLength || 1024,
      width: params.resourceType === 'image' ? 800 : undefined,
      height: params.resourceType === 'image' ? 1000 : undefined,
      isMock: true
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signParams: Record<string, string | number> = {
    folder: params.folder,
    public_id: params.publicIdShort,
    timestamp
  };
  const signature = await generateCloudinarySignature(signParams, cloudConfig.apiSecret);

  const formData = new FormData();
  formData.append('file', params.dataUri);
  formData.append('api_key', cloudConfig.apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', params.folder);
  formData.append('public_id', params.publicIdShort);
  formData.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudConfig.cloudName)}/${params.resourceType}/upload`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData
  });

  const rawText = await response.text();
  let parsed: any = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`CLOUDINARY_INVALID_RESPONSE: Upstream returned HTTP ${response.status} non-JSON body.`);
  }

  if (!response.ok || parsed?.error) {
    const errMsg = parsed?.error?.message || `HTTP ${response.status}`;
    throw new Error(`CLOUDINARY_UPLOAD_FAILED: ${errMsg}`);
  }

  const secureUrl = String(parsed.secure_url || parsed.url || '');
  if (!secureUrl) {
    throw new Error('CLOUDINARY_UPLOAD_FAILED: Missing secure_url in Cloudinary response.');
  }

  return {
    success: true,
    url: secureUrl,
    secure_url: secureUrl,
    public_id: String(parsed.public_id || `${params.folder}/${params.publicIdShort}`),
    resource_type: (parsed.resource_type === 'raw' ? 'raw' : 'image'),
    format: String(parsed.format || params.format || (params.resourceType === 'raw' ? 'pdf' : 'png')),
    bytes: Number(parsed.bytes || params.byteLength || 0),
    width: parsed.width ? Number(parsed.width) : undefined,
    height: parsed.height ? Number(parsed.height) : undefined
  };
}

/**
 * Generates an authenticated Cloudinary Admin Download API URL with SHA-1 signature.
 */
export async function generateSignedDownloadUrl(
  params: {
    publicId: string;
    resourceType: 'image' | 'raw';
    format?: string;
    attachment?: boolean;
  },
  cloudConfig: CloudinaryConfig
): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000);
  const signParams: Record<string, string | number> = {
    public_id: params.publicId,
    timestamp
  };
  if (params.format) {
    signParams.format = params.format;
  }
  if (params.attachment) {
    signParams.attachment = 'true';
  }

  const signature = await generateCloudinarySignature(signParams, cloudConfig.apiSecret);
  const query = new URLSearchParams({
    public_id: params.publicId,
    timestamp: String(timestamp),
    api_key: cloudConfig.apiKey,
    signature
  });
  if (params.format) query.set('format', params.format);
  if (params.attachment) query.set('attachment', 'true');

  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudConfig.cloudName)}/${params.resourceType}/download?${query.toString()}`;
}

/**
 * Destroys an asset on Cloudinary using exact resourceType ('raw' for PDFs, 'image' for PNG/JPG),
 * falling back cleanly across resource types if 'not found'.
 */
export async function destroyCloudinaryAsset(
  publicId: string,
  cloudConfig: CloudinaryConfig,
  options: { resourceType?: 'image' | 'raw' } = {}
): Promise<{ result: string; resourceType: 'image' | 'raw' }> {
  if (!publicId) {
    throw new Error('destroyCloudinaryAsset: publicId is required.');
  }

  if (isMockCloudinaryAllowed() && isMockOrPlaceholder(cloudConfig.cloudName)) {
    return { result: 'ok', resourceType: options.resourceType || (publicId.toLowerCase().endsWith('.pdf') ? 'raw' : 'image') };
  }

  const preferredType: 'image' | 'raw' =
    options.resourceType || (publicId.toLowerCase().endsWith('.pdf') ? 'raw' : 'image');
  const secondaryType: 'image' | 'raw' = preferredType === 'raw' ? 'image' : 'raw';
  const typesToTry: Array<'image' | 'raw'> = [preferredType, secondaryType];

  let lastResult = 'not found';
  for (const rType of typesToTry) {
    const timestamp = Math.floor(Date.now() / 1000);
    const idCandidates = [publicId];
    if (rType === 'image' && publicId.toLowerCase().endsWith('.pdf')) {
      idCandidates.push(publicId.replace(/\.pdf$/i, ''));
    }

    for (const candidateId of idCandidates) {
      const signParams: Record<string, string | number> = {
        invalidate: 'true',
        public_id: candidateId,
        timestamp
      };
      const signature = await generateCloudinarySignature(signParams, cloudConfig.apiSecret);
      const body = new URLSearchParams({
        public_id: candidateId,
        api_key: cloudConfig.apiKey,
        timestamp: String(timestamp),
        invalidate: 'true',
        signature
      });

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudConfig.cloudName)}/${rType}/destroy`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        }
      );

      const text = await res.text();
      let json: any = null;
      try {
        json = JSON.parse(text);
      } catch {}

      if (res.ok && json?.result === 'ok') {
        return { result: 'ok', resourceType: rType };
      }
      if (json?.result) {
        lastResult = String(json.result);
      } else if (!res.ok) {
        lastResult = `http_${res.status}`;
      }
    }
  }

  return { result: lastResult, resourceType: preferredType };
}

/**
 * Creates a remote Cloudinary folder via Basic-authenticated REST Admin API (Edge compatible).
 */
export async function createCloudinaryFolderRest(
  folderName: string,
  cloudConfig: CloudinaryConfig
): Promise<any> {
  const cleanFolder = folderName.trim().toLowerCase().replace(/[^a-z0-9_/-]/g, '-');
  if (isMockCloudinaryAllowed() && isMockOrPlaceholder(cloudConfig.cloudName)) {
    return { success: true, name: cleanFolder, path: cleanFolder, mock: true };
  }

  const credentials = `${cloudConfig.apiKey}:${cloudConfig.apiSecret}`;
  const encodedAuth =
    typeof btoa === 'function'
      ? btoa(credentials)
      : Buffer.from(credentials, 'utf-8').toString('base64');

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudConfig.cloudName)}/folders/${cleanFolder}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${encodedAuth}`
      }
    }
  );

  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Cloudinary folder creation failed with HTTP ${res.status}`);
  }
  if (!res.ok) {
    throw new Error(json?.error?.message || `Cloudinary HTTP ${res.status}`);
  }
  return json;
}
