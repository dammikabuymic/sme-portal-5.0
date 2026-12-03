import { getAuthHeaders } from '../services/catalogService';

export const MAX_BANK_SLIP_FILE_BYTES = 5 * 1024 * 1024; // 5MB strict cap

const FORBIDDEN_CLIENT_EXTENSIONS = new Set([
  '.webp', '.exe', '.dll', '.bat', '.cmd', '.sh', '.ps1', '.js', '.mjs', '.cjs',
  '.html', '.htm', '.svg', '.doc', '.docx', '.xls', '.xlsx', '.zip', '.rar', '.7z'
]);

export interface ClientSlipValidationResult {
  valid: boolean;
  code?: string;
  message?: string;
  detectedMime?: 'application/pdf' | 'image/png' | 'image/jpeg';
  alignedFileName?: string;
}

export interface UploadedCloudinaryAsset {
  success: boolean;
  url: string;
  public_id: string;
  uploadId: string | null;
  resource_type: 'image' | 'raw';
  format: string;
  bytes: number;
  width?: number;
  height?: number;
  fileHash?: string;
  originalFilename: string;
  fileMimeType: string;
}

function sniffBrowserHeaderBytes(bytes: Uint8Array): 'application/pdf' | 'image/png' | 'image/jpeg' | 'webp' | 'executable' | 'html' | 'unknown' {
  if (!bytes || bytes.length < 4) return 'unknown';
  if ((bytes[0] === 0x4d && bytes[1] === 0x5a) || (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46)) {
    return 'executable';
  }
  const head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 32)).trimStart().toLowerCase();
  if (head.startsWith('<!doctype') || head.startsWith('<html') || head.startsWith('<script') || head.startsWith('<svg')) {
    return 'html';
  }
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'application/pdf';
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a) {
    return 'image/png';
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'webp';
  }
  return 'unknown';
}

export function resolveAlignedFileName(fileName: string | undefined, dataUriOrMime: string): string {
  const mimeLower = dataUriOrMime.startsWith('data:')
    ? (dataUriOrMime.match(/^data:([^;]+);/)?.[1] || '').toLowerCase()
    : dataUriOrMime.toLowerCase();

  let targetExt = 'png';
  if (mimeLower.includes('pdf')) targetExt = 'pdf';
  else if (mimeLower.includes('jpeg') || mimeLower.includes('jpg')) targetExt = 'jpg';
  else if (mimeLower.includes('svg')) targetExt = 'svg';

  const base = (fileName || `deposit_slip.${targetExt}`).trim();
  const dotIdx = base.lastIndexOf('.');
  const stem = (dotIdx > 0 ? base.slice(0, dotIdx) : base).replace(/[^a-zA-Z0-9._-]/g, '_') || 'deposit_slip';
  return `${stem}.${targetExt}`;
}

/**
 * Client-side Magic-Byte & Security Validation for Bank Deposit Slips (PDF, PNG, JPG only <= 5MB).
 */
export async function validateClientBankSlipFile(file: File): Promise<ClientSlipValidationResult> {
  if (!file || file.size === 0) {
    return { valid: false, code: 'EMPTY_FILE', message: 'Selected file is empty (0 bytes).' };
  }

  if (file.size > MAX_BANK_SLIP_FILE_BYTES) {
    return {
      valid: false,
      code: 'OVERSIZED_FILE',
      message: 'File exceeds the 5 MB limit. Please compress or upload a smaller PNG, JPG, or PDF.'
    };
  }

  const lowerName = (file.name || '').trim().toLowerCase();
  const dotIdx = lowerName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : '';

  if (ext === '.webp' || file.type.toLowerCase() === 'image/webp') {
    return {
      valid: false,
      code: 'WEBP_NOT_SUPPORTED',
      message: 'WebP format is not supported for deposit slips. Please convert to PNG, JPG, or PDF.'
    };
  }

  if (ext && FORBIDDEN_CLIENT_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      code: 'FORBIDDEN_EXTENSION',
      message: `File type '${ext}' is blocked. Only PDF, PNG, and JPG receipts are permitted.`
    };
  }

  let detected: ReturnType<typeof sniffBrowserHeaderBytes> = 'unknown';
  try {
    const headerBuf = await file.slice(0, 32).arrayBuffer();
    detected = sniffBrowserHeaderBytes(new Uint8Array(headerBuf));
  } catch {
    return { valid: false, code: 'READ_ERROR', message: 'Unable to inspect file binary header.' };
  }

  if (detected === 'executable' || detected === 'html') {
    return {
      valid: false,
      code: 'SECURITY_REJECTED',
      message: 'Invalid file signature detected. Only genuine PNG, JPG, or PDF files are accepted.'
    };
  }

  if (detected === 'webp') {
    return {
      valid: false,
      code: 'WEBP_NOT_SUPPORTED',
      message: 'This file is encoded as WebP, which is not accepted. Please upload PNG, JPG, or PDF.'
    };
  }

  if (detected !== 'application/pdf' && detected !== 'image/png' && detected !== 'image/jpeg') {
    return {
      valid: false,
      code: 'MAGIC_BYTE_MISMATCH',
      message: 'File contents do not match a valid PNG, JPEG, or PDF document.'
    };
  }

  if (ext) {
    const matches =
      (detected === 'application/pdf' && ext === '.pdf') ||
      (detected === 'image/png' && ext === '.png') ||
      (detected === 'image/jpeg' && (ext === '.jpg' || ext === '.jpeg'));
    if (!matches) {
      return {
        valid: false,
        code: 'EXTENSION_MISMATCH',
        message: `Filename extension '${ext}' does not match actual file format (${detected}).`
      };
    }
  }

  return {
    valid: true,
    detectedMime: detected,
    alignedFileName: resolveAlignedFileName(file.name, detected)
  };
}

export function readFileAsDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as Data URI.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('File read error.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Preserves authentic PNG/JPG/PDF evidence intact when under 4.2MB or when preserveEvidence is enabled.
 * Only resizes oversized (>4.2MB) non-evidence general media images with a white matte for alpha channels.
 */
export async function optimizeImageForUpload(
  fileOrDataUri: File | string,
  options: { maxDimension?: number; quality?: number; preserveEvidence?: boolean } = {}
): Promise<string> {
  if (typeof fileOrDataUri === 'string') {
    return fileOrDataUri;
  }

  const file = fileOrDataUri;
  const mime = (file.type || '').toLowerCase();

  // Evidence Integrity & SVG/PDF bypass
  if (
    options.preserveEvidence ||
    mime === 'application/pdf' ||
    mime === 'image/svg+xml' ||
    file.size <= 4.2 * 1024 * 1024
  ) {
    return await readFileAsDataUri(file);
  }

  // Oversized auxiliary image resize (>4.2MB)
  const rawUri = await readFileAsDataUri(file);
  if (typeof document === 'undefined') return rawUri;

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const render = (maxDim: number, q: number): string => {
        const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 800) * ratio));
        const h = Math.max(1, Math.round((img.height || 600) * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return rawUri;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/jpeg', q);
      };

      const firstPass = render(options.maxDimension || 2200, options.quality || 0.9);
      if (firstPass.length > 6.1 * 1024 * 1024) {
        resolve(render(1800, 0.85));
      } else {
        resolve(firstPass);
      }
    };
    img.onerror = () => resolve(rawUri);
    img.src = rawUri;
  });
}

/**
 * Uploads Data URI (PNG, JPG, PDF) to protected server /api/cloudinary/upload endpoint.
 * Never returns raw base64 data: URL on failure — throws an actionable error instead.
 */
export async function uploadImageToCloudinary(
  fileDataUrl: string,
  folder: string = 'bank_deposit_slips',
  options: {
    fileName?: string;
    orderId?: string;
    destinationAccountId?: string;
    purpose?: 'bank_slip' | 'media' | 'onboarding_logo';
  } = {}
): Promise<UploadedCloudinaryAsset> {
  if (!fileDataUrl || typeof fileDataUrl !== 'string' || !fileDataUrl.startsWith('data:')) {
    throw new Error('Valid base64 Data URI is required for upload.');
  }

  const headers = getAuthHeaders();
  if (!headers['Authorization'] && typeof window !== 'undefined') {
    const fallbackToken =
      sessionStorage.getItem('customerToken') ||
      sessionStorage.getItem('csrlmpToken') ||
      sessionStorage.getItem('adminToken') ||
      '';
    if (fallbackToken) {
      headers['Authorization'] = `Bearer ${fallbackToken}`;
    }
  }

  const alignedName = resolveAlignedFileName(options.fileName, fileDataUrl);
  const purpose =
    options.purpose ||
    (folder.toLowerCase().includes('slip') || folder.toLowerCase().includes('receipt')
      ? 'bank_slip'
      : 'media');

  const response = await fetch('/api/cloudinary/upload', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({
      image: fileDataUrl,
      folder,
      fileName: alignedName,
      orderId: options.orderId,
      destinationAccountId: options.destinationAccountId,
      purpose
    })
  });

  const rawText = await response.text();
  let parsed: any = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`Upload server returned invalid response (HTTP ${response.status}).`);
  }

  if (!response.ok || !parsed?.success || !parsed?.url) {
    throw new Error(parsed?.message || parsed?.error || `Cloudinary upload failed (HTTP ${response.status}).`);
  }

  return {
    success: true,
    url: parsed.url,
    public_id: parsed.public_id || '',
    uploadId: parsed.uploadId || null,
    resource_type: parsed.resource_type === 'raw' ? 'raw' : 'image',
    format: parsed.format || (fileDataUrl.startsWith('data:application/pdf') ? 'pdf' : 'png'),
    bytes: Number(parsed.bytes || 0),
    width: parsed.width,
    height: parsed.height,
    fileHash: parsed.fileHash,
    originalFilename: parsed.originalFilename || alignedName,
    fileMimeType: parsed.fileMimeType || 'image/png'
  };
}
