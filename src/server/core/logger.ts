export function logSanitizedEvent(level: 'info' | 'warn' | 'error', category: string, message: string, meta: Record<string, any> = {}) {
  const timestamp = new Date().toISOString();
  const sanitizedMeta = { ...meta };

  // Strip sensitive fields
  const sensitiveKeys = [
    'NEON_DATABASE_URL', 
    'JWT_SECRET', 
    'GEMINI_API_KEY', 
    'CLOUDINARY_API_SECRET', 
    'PAYHERE_MERCHANT_SECRET',
    'password', 
    'secret', 
    'token', 
    'authorization', 
    'cookie', 
    'key', 
    'credential', 
    'card', 
    'cvv', 
    'md5sig', 
    'signature'
  ];
  for (const k of Object.keys(sanitizedMeta)) {
    if (sensitiveKeys.some(sk => k.toLowerCase().includes(sk.toLowerCase()))) {
      sanitizedMeta[k] = '[REDACTED]';
    }
  }

  const logPayload = {
    timestamp,
    level,
    category,
    message,
    meta: Object.keys(sanitizedMeta).length > 0 ? sanitizedMeta : undefined
  };

  if (level === 'error') {
    console.error(`[${timestamp}] [${category.toUpperCase()}] ERROR: ${message}`, Object.keys(sanitizedMeta).length ? sanitizedMeta : '');
  } else if (level === 'warn') {
    console.warn(`[${timestamp}] [${category.toUpperCase()}] WARN: ${message}`, Object.keys(sanitizedMeta).length ? sanitizedMeta : '');
  } else {
    console.log(`[${timestamp}] [${category.toUpperCase()}] INFO: ${message}`, Object.keys(sanitizedMeta).length ? sanitizedMeta : '');
  }
}
