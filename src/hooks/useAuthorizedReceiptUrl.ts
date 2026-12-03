import { useState, useEffect } from 'react';
import { getAuthHeaders } from '../services/catalogService';
import { isReceiptRetentionExpired } from '../utils/bankSlipUrlHelper';

export function useAuthorizedReceiptUrl(rawUrl?: string, retryNonce = 0) {
  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);
  const [errorCode, setErrorCode] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isRetentionExpired, setIsRetentionExpired] = useState<boolean>(false);

  useEffect(() => {
    if (!rawUrl || isReceiptRetentionExpired(rawUrl)) {
      const purged = isReceiptRetentionExpired(rawUrl);
      setResolvedUrl('');
      setMimeType('');
      setIsLoading(false);
      setHasError(purged);
      setErrorCode(purged ? 'RECEIPT_RETENTION_DELETED' : '');
      setErrorMessage(purged ? 'Receipt document was permanently purged after the 7-day retention window.' : '');
      setIsRetentionExpired(purged);
      return;
    }

    // Data or blob URIs are already local in memory
    if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:') || rawUrl.startsWith('/uploads/')) {
      setResolvedUrl(rawUrl);
      if (rawUrl.startsWith('data:')) {
        const match = rawUrl.match(/^data:([^;]+);/);
        setMimeType(match ? match[1] : 'image/png');
      } else if (rawUrl.toLowerCase().includes('.pdf')) {
        setMimeType('application/pdf');
      } else {
        setMimeType('image/png');
      }
      setIsLoading(false);
      setHasError(false);
      setErrorCode('');
      setErrorMessage('');
      setIsRetentionExpired(false);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();
    setIsLoading(true);
    setHasError(false);
    setErrorCode('');
    setErrorMessage('');
    setIsRetentionExpired(false);
    setResolvedUrl('');

    const targetUrl =
      rawUrl.includes('res.cloudinary.com') && !rawUrl.startsWith('/api/cloudinary/receipt-file')
        ? `/api/cloudinary/receipt-file?url=${encodeURIComponent(rawUrl)}`
        : rawUrl;

    let createdBlobUrl = '';
    const authHeaders = getAuthHeaders();
    const requestHeaders: Record<string, string> = {
      Accept: 'application/pdf,image/*,*/*'
    };
    if (authHeaders['Authorization']) {
      requestHeaders['Authorization'] = authHeaders['Authorization'];
    }

    fetch(targetUrl, {
      credentials: 'include',
      headers: requestHeaders,
      signal: controller.signal
    })
      .then(async (res) => {
        if (!res.ok) {
          let errJson: any = null;
          try {
            errJson = await res.json();
          } catch {}
          const err: any = new Error(errJson?.message || `HTTP ${res.status}`);
          err.status = res.status;
          err.code = errJson?.error || (res.status === 410 ? 'RECEIPT_RETENTION_DELETED' : `HTTP_${res.status}`);
          throw err;
        }
        const contentType = res.headers.get('content-type') || '';
        const blob = await res.blob();
        if (blob.size === 0) {
          throw new Error('Received empty document body.');
        }
        const authoritativeMime =
          contentType && !contentType.includes('octet-stream')
            ? contentType.split(';')[0].trim()
            : blob.type || 'image/png';

        if (isMounted) {
          createdBlobUrl = URL.createObjectURL(blob);
          setResolvedUrl(createdBlobUrl);
          setMimeType(authoritativeMime);
          setIsLoading(false);
          setHasError(false);
        }
      })
      .catch((err: any) => {
        if (!isMounted || err?.name === 'AbortError') return;
        const purged = err?.status === 410 || err?.code === 'RECEIPT_RETENTION_DELETED';
        setResolvedUrl(''); // Never leak or fall back to raw CDN URL on error
        setHasError(true);
        setIsRetentionExpired(purged);
        setErrorCode(err?.code || 'FETCH_ERROR');
        setErrorMessage(err?.message || 'Unable to load receipt from secure proxy.');
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
      controller.abort();
      if (createdBlobUrl) {
        try {
          URL.revokeObjectURL(createdBlobUrl);
        } catch {}
      }
    };
  }, [rawUrl, retryNonce]);

  return { resolvedUrl, mimeType, isLoading, hasError, errorCode, errorMessage, isRetentionExpired };
}

export async function downloadProtectedReceipt(
  url?: string,
  fallbackFilename = 'Bank_Deposit_Receipt'
): Promise<{ ok: boolean; error?: string }> {
  if (!url || isReceiptRetentionExpired(url)) {
    return { ok: false, error: 'Receipt is unavailable or purged after the 7-day retention window.' };
  }

  try {
    if (url.startsWith('data:') || url.startsWith('blob:')) {
      const link = document.createElement('a');
      link.href = url;
      link.download = fallbackFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return { ok: true };
    }

    const targetUrl =
      url.includes('res.cloudinary.com') && !url.startsWith('/api/cloudinary/receipt-file')
        ? `/api/cloudinary/receipt-file?url=${encodeURIComponent(url)}&download=1`
        : url.includes('?')
          ? `${url}&download=1`
          : `${url}?download=1`;

    const authHeaders = getAuthHeaders();
    const requestHeaders: Record<string, string> = {};
    if (authHeaders['Authorization']) {
      requestHeaders['Authorization'] = authHeaders['Authorization'];
    }

    const res = await fetch(targetUrl, {
      credentials: 'include',
      headers: requestHeaders
    });
    if (!res.ok) {
      let msg = `Download failed (HTTP ${res.status})`;
      try {
        const j = await res.json();
        if (j?.message) msg = j.message;
      } catch {}
      return { ok: false, error: msg };
    }

    const blob = await res.blob();
    const ct = res.headers.get('content-type') || blob.type || '';
    let finalFilename = fallbackFilename;
    if (!/\.(pdf|png|jpe?g)$/i.test(finalFilename)) {
      const ext = ct.includes('pdf') ? 'pdf' : ct.includes('jpeg') ? 'jpg' : 'png';
      finalFilename = `${finalFilename}.${ext}`;
    }

    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = finalFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {}
    }, 30000);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Unable to download receipt securely.' };
  }
}
