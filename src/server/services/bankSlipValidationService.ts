export {
  isValidSlipAttachment,
  validateSlipUrlOrData,
  normalizeBankReference,
  validateExactPaymentAmount,
  verifyBankSlipUploadPreconditions
} from './bankSlipPreconditions';

export const MAX_BANK_SLIP_BYTES = 5 * 1024 * 1024; // 5 MB strict binary cap

const FORBIDDEN_EXTENSIONS = new Set([
  '.exe', '.dll', '.bat', '.cmd', '.sh', '.ps1', '.js', '.mjs', '.cjs',
  '.html', '.htm', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.zip', '.rar', '.7z', '.tar', '.gz', '.php', '.py', '.rb'
]);

export type DetectedMagicType =
  | 'application/pdf'
  | 'image/png'
  | 'image/jpeg'
  | 'image/gif'
  | 'image/webp'
  | 'image/svg+xml'
  | 'application/x-executable'
  | 'text/html'
  | 'application/octet-stream';

/**
 * Inspects the binary header (first 16+ bytes) to determine authoritative file type.
 * Works uniformly in Node.js and Cloudflare Workers/Pages using Uint8Array.
 */
export function detectContentTypeFromBuffer(input: Uint8Array | ArrayBuffer): DetectedMagicType {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (!bytes || bytes.length < 3) return 'application/octet-stream';

  // Executable signatures: MZ (PE/DOS) or \x7FELF (Unix ELF)
  if ((bytes[0] === 0x4d && bytes[1] === 0x5a) || (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46)) {
    return 'application/x-executable';
  }

  // HTML / Script injection check
  const headText = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 64)))
    .trimStart()
    .toLowerCase();
  if (headText.startsWith('<!doctype') || headText.startsWith('<html') || headText.startsWith('<script')) {
    return 'text/html';
  }
  if (headText.startsWith('<svg') || (headText.startsWith('<?xml') && headText.includes('<svg'))) {
    return 'image/svg+xml';
  }

  // PDF: %PDF- (25 50 44 46 2D)
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return 'application/pdf';
  }
  if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return 'application/pdf';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // GIF8
  if (bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return 'image/gif';
  }

  // RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return 'application/octet-stream';
}

/**
 * Decodes Data URI or padded Base64 string safely across Node.js and Cloudflare Workers.
 */
export function decodeBase64CrossRuntime(base64Payload: string): Uint8Array {
  const cleaned = base64Payload.replace(/\s+/g, '');
  if (!cleaned) return new Uint8Array(0);

  if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
    return new Uint8Array(Buffer.from(cleaned, 'base64'));
  }

  const padded = cleaned.length % 4 === 0 ? cleaned : cleaned.padEnd(cleaned.length + (4 - (cleaned.length % 4)), '=');
  const binStr = atob(padded);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

/**
 * Computes SHA-256 hex digest using Web Crypto API (with Node fallback).
 */
export async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', bytes as unknown as BufferSource);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  const nodeCryptoMod = 'node:crypto';
  const nodeCrypto = await import(/* @vite-ignore */ nodeCryptoMod);
  return nodeCrypto.createHash('sha256').update(bytes).digest('hex');
}

export interface ValidatedSlipContent {
  valid: boolean;
  statusCode: number;
  code?: string;
  message?: string;
  mimeType?: 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/svg+xml';
  extension?: 'pdf' | 'png' | 'jpg' | 'svg';
  resourceType?: 'image' | 'raw';
  bytes?: Uint8Array;
  sizeBytes?: number;
  sha256Hash?: string;
}

export async function validateSlipFileContent(params: {
  dataUri: string;
  fileName?: string;
  allowSvg?: boolean;
}): Promise<ValidatedSlipContent> {
  const { dataUri, fileName, allowSvg = false } = params;

  if (!dataUri || typeof dataUri !== 'string') {
    return { valid: false, statusCode: 400, code: 'EMPTY_FILE', message: 'File payload is required.' };
  }

  const trimmed = dataUri.trim();
  const dataMatch = trimmed.match(/^data:([^;]+);base64,(.*)$/s);
  if (!dataMatch) {
    return { valid: false, statusCode: 400, code: 'INVALID_DATA_URI', message: 'Malformed base64 Data URI header.' };
  }

  const declaredMime = dataMatch[1].trim().toLowerCase();
  const base64Body = dataMatch[2].trim();

  if (fileName) {
    const lowerName = fileName.trim().toLowerCase();
    const dotIdx = lowerName.lastIndexOf('.');
    const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : '';
    if (ext === '.webp') {
      return {
        valid: false,
        statusCode: 400,
        code: 'WEBP_NOT_SUPPORTED',
        message: 'WebP format is not supported for bank deposit receipts. Please upload PNG, JPG, or PDF.'
      };
    }
    if (ext && FORBIDDEN_EXTENSIONS.has(ext)) {
      return {
        valid: false,
        statusCode: 400,
        code: 'FORBIDDEN_EXTENSION',
        message: `File extension '${ext}' is not permitted.`
      };
    }
  }

  if (declaredMime === 'image/webp') {
    return {
      valid: false,
      statusCode: 400,
      code: 'WEBP_NOT_SUPPORTED',
      message: 'WebP format is not supported for bank deposit receipts. Please upload PNG, JPG, or PDF.'
    };
  }

  // Decode bytes
  let bytes: Uint8Array;
  try {
    bytes = decodeBase64CrossRuntime(base64Body);
  } catch {
    return { valid: false, statusCode: 400, code: 'INVALID_BASE64', message: 'Invalid base64 encoding.' };
  }

  if (!bytes || bytes.length === 0) {
    return { valid: false, statusCode: 400, code: 'EMPTY_FILE', message: 'Uploaded file is empty (0 bytes).' };
  }

  if (bytes.length > MAX_BANK_SLIP_BYTES) {
    return {
      valid: false,
      statusCode: 413,
      code: 'OVERSIZED_FILE',
      message: 'File size exceeds the strict 5 MB limit.'
    };
  }

  const detected = detectContentTypeFromBuffer(bytes);

  if (detected === 'application/x-executable') {
    return {
      valid: false,
      statusCode: 400,
      code: 'EXECUTABLE_REJECTED',
      message: 'Security check failed: executable file signatures are not permitted.'
    };
  }

  if (detected === 'text/html') {
    return {
      valid: false,
      statusCode: 400,
      code: 'HTML_REJECTED',
      message: 'Security check failed: HTML/script content is not permitted.'
    };
  }

  if (detected === 'image/webp') {
    return {
      valid: false,
      statusCode: 400,
      code: 'WEBP_NOT_SUPPORTED',
      message: 'WebP format is not supported for bank deposit receipts. Please upload PNG, JPG, or PDF.'
    };
  }

  const allowedDetected =
    detected === 'application/pdf' ||
    detected === 'image/png' ||
    detected === 'image/jpeg' ||
    (allowSvg && detected === 'image/svg+xml');

  if (!allowedDetected) {
    return {
      valid: false,
      statusCode: 400,
      code: 'MAGIC_BYTE_MISMATCH',
      message: 'File magic bytes do not match a valid PNG, JPEG, or PDF document.'
    };
  }

  // Strict MIME-to-magic-byte parity
  const normalizedDeclared = declaredMime === 'image/jpg' ? 'image/jpeg' : declaredMime;
  if (normalizedDeclared !== detected) {
    return {
      valid: false,
      statusCode: 400,
      code: 'MIME_MISMATCH',
      message: `Declared MIME type '${declaredMime}' does not match detected file signature '${detected}'.`
    };
  }

  // Strict extension-to-magic-byte parity
  if (fileName) {
    const lowerName = fileName.trim().toLowerCase();
    const dotIdx = lowerName.lastIndexOf('.');
    const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : '';
    if (ext) {
      const extMatches =
        (detected === 'application/pdf' && ext === '.pdf') ||
        (detected === 'image/png' && ext === '.png') ||
        (detected === 'image/jpeg' && (ext === '.jpg' || ext === '.jpeg')) ||
        (detected === 'image/svg+xml' && ext === '.svg');
      if (!extMatches) {
        return {
          valid: false,
          statusCode: 400,
          code: 'EXTENSION_MISMATCH',
          message: `Filename extension '${ext}' does not match file signature '${detected}'.`
        };
      }
    }
  }

  const sha256Hash = await computeSha256Hex(bytes);
  const extension: 'pdf' | 'png' | 'jpg' | 'svg' =
    detected === 'application/pdf' ? 'pdf' : detected === 'image/png' ? 'png' : detected === 'image/svg+xml' ? 'svg' : 'jpg';
  const resourceType: 'image' | 'raw' = detected === 'application/pdf' ? 'raw' : 'image';

  return {
    valid: true,
    statusCode: 200,
    mimeType: detected as any,
    extension,
    resourceType,
    bytes,
    sizeBytes: bytes.length,
    sha256Hash
  };
}

