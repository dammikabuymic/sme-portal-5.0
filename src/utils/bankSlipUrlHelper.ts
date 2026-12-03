export function isReceiptRetentionExpired(url?: string, deletionStatus?: string): boolean {
  if (!url) return false;
  return deletionStatus === 'DELETED' || url === '[DELETED_AFTER_RETENTION]';
}

export function hasValidBankSlipAttachment(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed === '[deleted_after_retention]') return false;
  if (trimmed.includes('unsplash.com') || trimmed.includes('placeholder.com') || trimmed.includes('example.com')) return false;
  return true;
}

export function unwrapReceiptUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('/9j/')) return `data:image/jpeg;base64,${trimmed}`;
  if (trimmed.startsWith('iVBORw0KGgo')) return `data:image/png;base64,${trimmed}`;
  if (trimmed.startsWith('JVBERi')) return `data:application/pdf;base64,${trimmed}`;
  return trimmed;
}

export function getBankSlipDisplayUrl(rawUrl?: string, deletionStatus?: string): string {
  if (!hasValidBankSlipAttachment(rawUrl) || isReceiptRetentionExpired(rawUrl, deletionStatus)) {
    return '';
  }
  const cleanUrl = unwrapReceiptUrl(rawUrl);
  if (cleanUrl.startsWith('data:') || cleanUrl.startsWith('blob:') || cleanUrl.startsWith('/uploads/')) {
    return cleanUrl;
  }
  if (cleanUrl.startsWith('/api/cloudinary/receipt-file')) {
    return cleanUrl;
  }
  if (cleanUrl.includes('res.cloudinary.com')) {
    return `/api/cloudinary/receipt-file?url=${encodeURIComponent(cleanUrl)}`;
  }
  return cleanUrl;
}

export function getBankSlipDownloadUrl(rawUrl?: string, deletionStatus?: string): string {
  const display = getBankSlipDisplayUrl(rawUrl, deletionStatus);
  if (!display) return '';
  if (display.includes('?')) {
    return `${display}&download=1`;
  }
  return `${display}?download=1`;
}

export function isPdfUrl(url?: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return lower.includes('.pdf') || lower.includes('resource_type=raw') || lower.includes('format=pdf') || lower.startsWith('data:application/pdf');
}

export function isPdfFile(mimeType?: string, url?: string): boolean {
  if (mimeType && mimeType.toLowerCase().includes('pdf')) return true;
  return isPdfUrl(url);
}
