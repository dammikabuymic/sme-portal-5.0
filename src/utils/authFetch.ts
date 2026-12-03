export interface AuthFetchResult<T = any> {
  ok: boolean;
  status: number;
  data: (T & { success?: boolean; error?: string; message?: string; code?: string }) | null;
  errorMessage?: string;
}

export interface AuthFetchOptions extends RequestInit {
  /**
   * Only set true on safe / non-mutating requests (e.g. GET /me, code requests, code verify).
   * State-mutating password updates should leave this false to avoid double submissions.
   */
  retryOnNetworkError?: boolean;
}

const NETWORK_FAILURE_MESSAGE =
  'Unable to reach the authentication server. Please verify your network connection and ensure the server is running, then try again.';

export function isNetworkFetchError(err: unknown): boolean {
  if (!err) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = String((err as any)?.message || err || '').toLowerCase();
  const name = String((err as any)?.name || '').toLowerCase();
  return (
    name === 'typeerror' ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('network request failed') ||
    msg.includes('err_connection')
  );
}

export function formatAuthError(err: unknown, fallback = 'Authentication request failed.'): string {
  if (isNetworkFetchError(err)) {
    return NETWORK_FAILURE_MESSAGE;
  }
  const msg = String((err as any)?.message || '').trim();
  return msg || fallback;
}

export async function authFetchJson<T = any>(
  url: string,
  options: AuthFetchOptions = {}
): Promise<AuthFetchResult<T>> {
  const { retryOnNetworkError = false, headers: rawHeaders, ...rest } = options;

  const headers = new Headers(rawHeaders || {});
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (rest.body !== undefined && typeof FormData !== 'undefined' && !(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const fetchInit: RequestInit = {
    ...rest,
    headers,
    credentials: rest.credentials ?? 'include',
  };

  let res: Response | null = null;
  let lastError: unknown = null;
  const maxAttempts = retryOnNetworkError ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      res = await fetch(url, fetchInit);
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isNetworkFetchError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        continue;
      }
    }
  }

  if (!res) {
    return {
      ok: false,
      status: 0,
      data: null,
      errorMessage: formatAuthError(lastError),
    };
  }

  let rawText = '';
  try {
    rawText = await res.text();
  } catch (err) {
    return {
      ok: false,
      status: res.status,
      data: null,
      errorMessage: formatAuthError(err, `Server returned HTTP ${res.status}.`),
    };
  }

  let parsed: any = null;
  if (rawText && rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const serverMsg = parsed?.error || parsed?.message;
    const statusFallback =
      res.status >= 500
        ? `Authentication service temporarily unavailable (HTTP ${res.status}). Please try again.`
        : res.status === 429
        ? 'Too many requests. Please wait a moment before trying again.'
        : `Request failed (HTTP ${res.status}).`;
    return {
      ok: false,
      status: res.status,
      data: parsed,
      errorMessage: serverMsg || statusFallback,
    };
  }

  return {
    ok: true,
    status: res.status,
    data: parsed,
    errorMessage: parsed?.success === false ? (parsed?.error || parsed?.message || 'Request failed.') : undefined,
  };
}
