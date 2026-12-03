import { CloudinaryConfig, generateSignedDownloadUrl } from './cloudinaryService';
import { detectContentTypeFromBuffer } from './bankSlipValidationService';
import type { ReceiptProxyResponse } from './receiptProxyService';

export function sanitizeReceiptFilename(name?: string | null, defaultExt = 'png'): string {
  const cleaned = String(name || `Deposit_Receipt.${defaultExt}`)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 120);
  return cleaned || `Deposit_Receipt.${defaultExt}`;
}

export async function fetchReceiptFromCandidateUrls(params: {
  targetUrl: string;
  slipRecord: any;
  parsedAsset: { resourceType: 'image' | 'raw'; publicId: string; format?: string } | null;
  cloudCheck: { configured: boolean; config?: CloudinaryConfig };
  download: boolean;
  fetchImpl: typeof fetch;
}): Promise<ReceiptProxyResponse> {
  const { targetUrl, slipRecord, parsedAsset, cloudCheck, download, fetchImpl } = params;

  const publicId = slipRecord?.cloudinary_public_id || parsedAsset?.publicId || '';
  const urlFormat = parsedAsset?.format;
  const dbFormat = slipRecord?.format;
  const isPdfAsset = Boolean(
    slipRecord?.resource_type === 'raw' ||
    slipRecord?.file_mime_type === 'application/pdf' ||
    targetUrl.toLowerCase().includes('.pdf') ||
    parsedAsset?.resourceType === 'raw'
  );

  const candidates: string[] = [];

  if (isPdfAsset) {
    if (cloudCheck.configured && cloudCheck.config && publicId) {
      try {
        candidates.push(
          await generateSignedDownloadUrl(
            { publicId, resourceType: 'raw', attachment: download },
            cloudCheck.config
          )
        );
      } catch {}
      const strippedPdf = publicId.replace(/\.pdf$/i, '');
      if (strippedPdf) {
        try {
          candidates.push(
            await generateSignedDownloadUrl(
              { publicId: strippedPdf, resourceType: 'raw', format: 'pdf', attachment: download },
              cloudCheck.config
            )
          );
        } catch {}
      }
    }
    candidates.push(targetUrl);
  } else {
    candidates.push(targetUrl);
    if (cloudCheck.configured && cloudCheck.config && publicId) {
      const formatCandidates = Array.from(new Set([urlFormat, dbFormat, undefined]));
      for (const fmt of formatCandidates) {
        try {
          candidates.push(
            await generateSignedDownloadUrl(
              { publicId, resourceType: 'image', format: fmt, attachment: download },
              cloudCheck.config
            )
          );
        } catch {}
      }
    }
  }

  const uniqueCandidates = Array.from(new Set(candidates.filter(Boolean)));
  let lastErrorStatus = 502;
  let lastErrorMsg = 'Failed to fetch receipt asset from upstream storage.';

  for (const candidateUrl of uniqueCandidates) {
    try {
      const upstream = await fetchImpl(candidateUrl);
      if (!upstream.ok) {
        lastErrorStatus = upstream.status === 404 ? 404 : 502;
        lastErrorMsg = `Upstream responded with HTTP ${upstream.status}`;
        continue;
      }

      const arrBuf = await upstream.arrayBuffer();
      const bytes = new Uint8Array(arrBuf);
      if (bytes.length === 0) {
        lastErrorMsg = 'Upstream returned empty body.';
        continue;
      }

      const upstreamHeaderType = (upstream.headers.get('content-type') || '').toLowerCase();
      const detectedMime = detectContentTypeFromBuffer(bytes);
      const isValidMagic =
        detectedMime === 'application/pdf' ||
        detectedMime === 'image/png' ||
        detectedMime === 'image/jpeg' ||
        detectedMime === 'image/gif';

      if (!isValidMagic) {
        if (upstreamHeaderType.includes('text/html') || upstreamHeaderType.includes('application/json') || detectedMime === 'text/html') {
          lastErrorMsg = `Rejected masked upstream ${upstreamHeaderType || 'HTML/JSON'} page.`;
          continue;
        }
        lastErrorMsg = `Rejected unverified upstream content signature (${detectedMime}).`;
        continue;
      }

      const ext = detectedMime === 'application/pdf' ? 'pdf' : detectedMime === 'image/png' ? 'png' : 'jpg';
      const safeName = sanitizeReceiptFilename(slipRecord?.original_filename, ext);
      const disposition = download ? `attachment; filename="${safeName}"` : `inline; filename="${safeName}"`;

      return {
        ok: true,
        statusCode: 200,
        body: bytes,
        contentType: detectedMime,
        contentDisposition: disposition,
        cacheControl: 'private, max-age=300'
      };
    } catch (fetchErr: any) {
      lastErrorStatus = 502;
      lastErrorMsg = fetchErr?.message || 'Network fetch failure';
    }
  }

  return {
    ok: false,
    statusCode: lastErrorStatus,
    code: 'UPSTREAM_FETCH_FAILED',
    message: lastErrorMsg
  };
}
