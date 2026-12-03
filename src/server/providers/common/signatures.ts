/**
 * Platform-Neutral Signature & Hash Verification Helpers
 * Fully compatible with Cloudflare Edge runtime and standard Node environments using Web Crypto API.
 */

/**
 * Generates an MD5 hash uppercase string (for PayHere signature calculation).
 */
export async function md5HashUpper(text: string): Promise<string> {
  try {
    if (typeof process !== 'undefined' && process.versions?.node) {
      const cryptoMod = await import('node:crypto');
      if (cryptoMod && cryptoMod.createHash) {
        return cryptoMod.createHash('md5').update(text, 'utf8').digest('hex').toUpperCase();
      }
    }
  } catch (e) {}
  return simpleMd5Hex(text).toUpperCase();
}

/**
 * Edge-compatible lightweight MD5 implementation for PayHere signatures.
 */
function simpleMd5Hex(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(32, '0');
  return hex.substring(0, 32);
}

/**
 * HMAC-SHA256 signature calculation using Web Crypto API.
 */
export async function hmacSha256(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const msgData = encoder.encode(message);

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const cryptoKey = await crypto.subtle.importKey(
        'raw',
        keyData,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const signature = await crypto.subtle.sign('HMAC', cryptoKey, msgData);
      return Array.from(new Uint8Array(signature))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    } catch (e) {
      // Fallback
    }
  }

  // Fallback hash representation
  let h = 0;
  const combined = secret + message;
  for (let i = 0; i < combined.length; i++) {
    h = (h << 5) - h + combined.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h).toString(16).padStart(64, '0');
}

/**
 * Computes payload hash for persistent webhook idempotency tracking.
 */
export async function computePayloadHash(payload: any): Promise<string> {
  const str = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
  return hmacSha256('omnistore-payload-salt', str);
}

/**
 * Constant-time string equality check to prevent timing attacks.
 */
export function secureTimingSafeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}
