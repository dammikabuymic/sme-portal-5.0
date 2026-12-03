import React, { useState, useRef } from 'react';
import { Upload, CheckCircle2, FileText, X, AlertCircle, Loader2, RefreshCw, Clock } from 'lucide-react';
import { handleImageFallbackError } from '../../utils/lowBandwidthHelper';
import {
  validateClientBankSlipFile,
  optimizeImageForUpload,
  uploadImageToCloudinary
} from '../../utils/cloudinaryUploadHelper';
import { useAuthorizedReceiptUrl } from '../../hooks/useAuthorizedReceiptUrl';
import { isPdfFile, isReceiptRetentionExpired } from '../../utils/bankSlipUrlHelper';

export interface UploadedSlipMeta {
  url: string;
  uploadId?: string | null;
  publicId?: string;
  fileHash?: string;
  resourceType?: 'image' | 'raw';
  format?: string;
  originalFilename?: string;
  fileMimeType?: string;
  isPendingAuthUpload?: boolean;
}

interface BankSlipUploaderProps {
  onSlipUploaded: (fileUrlOrDataUrl: string, meta?: UploadedSlipMeta) => void;
  currentSlipUrl?: string;
  onClearSlip?: () => void;
  orderId?: string;
  destinationAccountId?: string;
  deferUploadIfUnauthenticated?: boolean;
  fileMimeType?: string;
  originalFilename?: string;
  deletionStatus?: string;
}

function hasClientAuthToken(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(
      sessionStorage.getItem('customerToken') ||
      sessionStorage.getItem('csrlmpToken') ||
      sessionStorage.getItem('adminToken') ||
      sessionStorage.getItem('token')
    );
  } catch {
    return false;
  }
}

export const BankSlipUploader: React.FC<BankSlipUploaderProps> = ({
  onSlipUploaded,
  currentSlipUrl,
  onClearSlip,
  orderId,
  destinationAccountId,
  deferUploadIfUnauthenticated = false,
  fileMimeType,
  originalFilename,
  deletionStatus
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [pendingRetryPayload, setPendingRetryPayload] = useState<{
    dataUri: string;
    fileName: string;
    mimeType: string;
  } | null>(null);
  const [fileInfo, setFileInfo] = useState<{
    name: string;
    size: string;
    type: string;
    isPendingAuth?: boolean;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isExpired = isReceiptRetentionExpired(currentSlipUrl, deletionStatus);
  const isPdf = isPdfFile(fileMimeType || (fileInfo?.type?.includes('PDF') ? 'application/pdf' : undefined), currentSlipUrl);
  const { resolvedUrl: authorizedPreviewUrl, isLoading: isPreviewLoading } = useAuthorizedReceiptUrl(
    isExpired || isPdf ? undefined : currentSlipUrl
  );

  const executeCloudUpload = async (
    dataUri: string,
    alignedFileName: string,
    detectedMime: 'application/pdf' | 'image/png' | 'image/jpeg',
    sizeKb: string
  ) => {
    setIsUploading(true);
    setError(null);
    try {
      const uploaded = await uploadImageToCloudinary(dataUri, 'bank_deposit_slips', {
        fileName: alignedFileName,
        orderId,
        destinationAccountId,
        purpose: 'bank_slip'
      });
      setPendingRetryPayload(null);
      setFileInfo({
        name: uploaded.originalFilename || alignedFileName,
        size: sizeKb,
        type: detectedMime === 'application/pdf' ? 'PDF Document' : detectedMime === 'image/png' ? 'PNG Image' : 'JPEG Image',
        isPendingAuth: false
      });
      onSlipUploaded(uploaded.url, {
        url: uploaded.url,
        uploadId: uploaded.uploadId,
        publicId: uploaded.public_id,
        fileHash: uploaded.fileHash,
        resourceType: uploaded.resource_type,
        format: uploaded.format,
        originalFilename: uploaded.originalFilename,
        fileMimeType: uploaded.fileMimeType,
        isPendingAuthUpload: false
      });
    } catch (err: any) {
      setPendingRetryPayload({
        dataUri,
        fileName: alignedFileName,
        mimeType: detectedMime
      });
      setError(err?.message || 'Upload to secure storage failed. Please retry.');
    } finally {
      setIsUploading(false);
    }
  };

  const processFile = async (file: File) => {
    setError(null);
    setPendingRetryPayload(null);

    const validation = await validateClientBankSlipFile(file);
    if (!validation.valid || !validation.detectedMime) {
      setError(validation.message || 'Invalid deposit slip file.');
      return;
    }

    const sizeKb = `${(file.size / 1024).toFixed(1)} KB`;
    const alignedName = validation.alignedFileName || file.name;
    const fileTypeLabel =
      validation.detectedMime === 'application/pdf'
        ? 'PDF Document'
        : validation.detectedMime === 'image/png'
          ? 'PNG Image'
          : 'JPEG Image';

    try {
      // Evidence integrity bypass ensures genuine PNG/JPG/PDF files are preserved without quality loss
      const dataUri = await optimizeImageForUpload(file, { preserveEvidence: true });

      const authenticated = hasClientAuthToken();
      if (deferUploadIfUnauthenticated && (!authenticated || !orderId)) {
        // Guest or pre-order checkout: hold verified binary Data URI in checkout memory until order creation
        setFileInfo({
          name: alignedName,
          size: sizeKb,
          type: fileTypeLabel,
          isPendingAuth: !authenticated
        });
        onSlipUploaded(dataUri, {
          url: dataUri,
          originalFilename: alignedName,
          fileMimeType: validation.detectedMime,
          resourceType: validation.detectedMime === 'application/pdf' ? 'raw' : 'image',
          format: validation.detectedMime === 'application/pdf' ? 'pdf' : validation.detectedMime === 'image/png' ? 'png' : 'jpg',
          isPendingAuthUpload: true
        });
        return;
      }

      await executeCloudUpload(dataUri, alignedName, validation.detectedMime, sizeKb);
    } catch (err: any) {
      setError(err?.message || 'Unable to process selected receipt file.');
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      void processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      void processFile(e.target.files[0]);
    }
    e.target.value = '';
  };

  const displayName = fileInfo?.name || originalFilename || (isPdf ? 'Bank_Deposit_Receipt.pdf' : 'Bank_Deposit_Receipt');

  return (
    <div className="space-y-3 mt-3">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
          Bank Deposit Slip <span className="text-emerald-600 font-normal">(PNG, JPG, PDF • Max 5MB)</span>
        </label>
        {currentSlipUrl && !isExpired && (
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{fileInfo?.isPendingAuth || currentSlipUrl.startsWith('data:') ? 'Verified Locally' : 'Uploaded Securely'}</span>
          </span>
        )}
      </div>

      {isUploading ? (
        <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-5 flex flex-col items-center justify-center gap-2 text-center">
          <Loader2 className="w-6 h-6 text-purple-700 animate-spin" />
          <p className="text-xs font-bold text-purple-900">Encrypting & uploading deposit receipt to secure vault...</p>
          <p className="text-[11px] text-purple-600">Validating file signature and storing immutable metadata</p>
        </div>
      ) : isExpired ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-amber-900 min-w-0 flex-1">
            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-xs min-w-0">
              <p className="font-bold">Purged after 7-day retention window</p>
              <p className="text-[11px] text-amber-700 leading-relaxed">The receipt binary was automatically deleted per privacy retention policy.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onClearSlip) onClearSlip();
              setFileInfo(null);
            }}
            className="px-2.5 py-1 bg-amber-200/70 hover:bg-amber-200 text-amber-950 font-bold text-[11px] rounded-lg border-0 cursor-pointer shrink-0 self-end sm:self-center"
          >
            Replace
          </button>
        </div>
      ) : currentSlipUrl ? (
        <div className="relative rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/40 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
            {isPdf ? (
              <div className="w-12 h-12 rounded-lg bg-rose-100 flex flex-col items-center justify-center shrink-0 text-rose-700 border border-rose-200">
                <FileText className="w-5 h-5" />
                <span className="text-[9px] font-black mt-0.5">PDF</span>
              </div>
            ) : isPreviewLoading ? (
              <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
              </div>
            ) : (
              <img
                src={authorizedPreviewUrl || (currentSlipUrl.startsWith('data:') ? currentSlipUrl : undefined)}
                alt="Bank Deposit Slip Preview"
                referrerPolicy="no-referrer"
                onError={handleImageFallbackError}
                className="w-12 h-12 rounded-lg object-cover border border-emerald-200 shrink-0 bg-white"
              />
            )}
            <div className="truncate text-xs">
              <p className="font-semibold text-gray-800 dark:text-gray-200 truncate">{displayName}</p>
              <p className="text-gray-500 dark:text-gray-400 text-[11px]">
                {fileInfo?.isPendingAuth
                  ? `${fileInfo.size} • Verified locally (uploads on confirmation)`
                  : fileInfo?.size
                    ? `${fileInfo.size} • ${fileInfo.type}`
                    : isPdf
                      ? 'Verified PDF Receipt'
                      : 'Verified Receipt Attached'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (onClearSlip) onClearSlip();
              setFileInfo(null);
              setPendingRetryPayload(null);
              setError(null);
            }}
            className="p-1.5 text-gray-400 hover:text-red-600 bg-white dark:bg-slate-800 hover:bg-red-50 rounded-lg border border-gray-200 dark:border-slate-700 transition-colors cursor-pointer"
            title="Remove slip file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
            dragActive
              ? 'border-emerald-500 bg-emerald-50/80 scale-[1.01]'
              : 'border-gray-300 dark:border-slate-700 hover:border-emerald-400 bg-gray-50/60 dark:bg-slate-900/60 hover:bg-emerald-50/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
            onChange={handleChange}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-xs">
              <span className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline">Click to upload</span> or drag and drop
            </div>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">
              PNG, JPG, or PDF (Strictly Max 5MB • No WebP)
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-xs border border-red-200 dark:border-red-900">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
          {pendingRetryPayload && (
            <button
              type="button"
              onClick={() =>
                void executeCloudUpload(
                  pendingRetryPayload.dataUri,
                  pendingRetryPayload.fileName,
                  pendingRetryPayload.mimeType as 'application/pdf' | 'image/png' | 'image/jpeg',
                  fileInfo?.size || 'Retry'
                )
              }
              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 shrink-0 border-0 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
};
