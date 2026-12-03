import React from 'react';
import { Camera, CameraOff, Crop, RefreshCw, Trash2, Upload, X, LayoutGrid } from 'lucide-react';
import { getTemplateRecommendedProductSpec } from '../../../../../utils/image/templateImageSpecs';
import { sanitizeImageUrl, LOCAL_PRODUCT_PLACEHOLDER_PATH } from '../../../../../utils/image/imagePlaceholder';
import { handleImageFallbackError } from '../../../../../utils/lowBandwidthHelper';

interface ProductImagesUploaderProps {
  t: (key: string) => string;
  activeLayout?: string;
  productImages: (string | null)[];
  isUploading: number | null;
  isAdminCameraEnabled?: boolean;
  onToggleAdminCamera?: (enabled: boolean) => void;
  isCameraActive: boolean;
  isCameraStreamActive: boolean;
  activeCameraIndex: number | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  fileInputRefs: React.RefObject<HTMLInputElement | null>[];
  startCamera: (idx: number) => void;
  activateCameraStream: () => void;
  stopCamera: () => void;
  capturePhoto: () => void;
  handleImageFileChange: (e: React.ChangeEvent<HTMLInputElement>, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  openCropForExistingSlot?: (src: string, idx: number, folder: 'web-1-sample-product' | 'web-1-sample-content') => void;
  removeProductImageSlot: (idx: number) => void;
}

export const ProductImagesUploader: React.FC<ProductImagesUploaderProps> = ({
  t,
  activeLayout,
  productImages,
  isUploading,
  isAdminCameraEnabled = false,
  onToggleAdminCamera,
  isCameraActive,
  isCameraStreamActive,
  activeCameraIndex,
  videoRef,
  canvasRef,
  fileInputRefs,
  startCamera,
  activateCameraStream,
  stopCamera,
  capturePhoto,
  handleImageFileChange,
  openCropForExistingSlot,
  removeProductImageSlot
}) => {
  const activeSpec = getTemplateRecommendedProductSpec(activeLayout);

  return (
    <div className="space-y-3 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900">{t('product_images_max')}</h4>
          <p className="text-xs text-slate-400 mt-0.5">
            {isAdminCameraEnabled
              ? t('capture_desc')
              : 'Upload product photos directly, or enable Admin Camera Access to take live product photos.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onToggleAdminCamera && (
            <button
              type="button"
              onClick={() => onToggleAdminCamera(!isAdminCameraEnabled)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                isAdminCameraEnabled
                  ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
              title={isAdminCameraEnabled ? 'Disable camera capture for product images' : 'Enable camera capture for product images'}
            >
              {isAdminCameraEnabled ? (
                <>
                  <Camera className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Camera Enabled (Disable)</span>
                </>
              ) : (
                <>
                  <CameraOff className="w-3.5 h-3.5 text-slate-500" />
                  <span>Enable Camera</span>
                </>
              )}
            </button>
          )}

          <div className="inline-flex items-start sm:items-center gap-2 bg-emerald-50 border border-emerald-200/80 text-emerald-900 px-3 py-1.5 rounded-xl text-[11px] font-medium max-w-full">
            <LayoutGrid className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
            <span className="break-words">
              Template <strong>#{activeSpec.templateNumber} {activeSpec.templateLabel}</strong>: Recommended{' '}
              <strong className="font-mono">{activeSpec.recommendedWidth}×{activeSpec.recommendedHeight}px ({activeSpec.productCardRatio})</strong>
            </span>
          </div>
        </div>
      </div>

      {isAdminCameraEnabled && isCameraActive && (
        <div className="bg-slate-900 rounded-xl p-4 text-white flex flex-col items-center gap-4 border border-emerald-500 shadow-lg">
          <div className="flex justify-between items-center w-full">
            <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 animate-pulse font-sans">
              <Camera className="w-4 h-4" /> {t('live_mobile_cam')} ({t('slot')} {activeCameraIndex! + 1})
            </span>
            <button 
              id="camera-overlay-close-btn"
              onClick={stopCamera}
              className="text-xs text-slate-400 hover:text-white p-1.5 hover:bg-slate-800 rounded-lg cursor-pointer font-sans border-0 flex items-center gap-1 transition"
              title={t('close_camera')}
            >
              <X className="w-4 h-4" />
              <span className="sr-only">{t('close_camera')}</span>
            </button>
          </div>
          {!isCameraStreamActive ? (
            <div className="flex flex-col items-center py-6 gap-3">
              <div className="p-3 bg-emerald-500/20 rounded-2xl text-emerald-400">
                <Camera className="w-8 h-8" />
              </div>
              <p className="text-xs text-slate-300 text-center max-w-xs font-sans">
                Camera access is paused. Click below to activate camera stream.
              </p>
              <button
                type="button"
                onClick={activateCameraStream}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer border-0 flex items-center gap-2 font-sans"
              >
                <Camera className="w-4 h-4" /> Use Camera
              </button>
            </div>
          ) : (
            <>
              <video ref={videoRef} className="w-full max-w-sm rounded-xl overflow-hidden bg-black" playsInline />
              <button 
                onClick={capturePhoto}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-2.5 rounded-full flex items-center gap-2 text-sm shadow-md transition cursor-pointer font-sans border-0"
              >
                <Camera className="w-5 h-5" /> {t('snap_image')}
              </button>
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {productImages.map((img, i) => (
          <div key={i} className="relative aspect-square border-2 border-dashed border-slate-200 hover:border-emerald-300 rounded-xl flex flex-col items-center justify-center bg-slate-50/50 group overflow-hidden transition-all">
            {isUploading === i ? (
              <div className="flex flex-col items-center gap-1.5 p-3">
                <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-[10px] text-slate-500 font-medium font-sans">{t('uploading')}</span>
              </div>
            ) : img ? (
              <>
                <img
                  src={sanitizeImageUrl(img) || LOCAL_PRODUCT_PLACEHOLDER_PATH}
                  alt={`Slot ${i + 1}`}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={handleImageFallbackError}
                />
                <div className="absolute inset-0 bg-slate-950/65 opacity-0 group-hover:opacity-100 focus-within:opacity-100 flex items-center justify-center gap-1.5 transition-opacity">
                  {openCropForExistingSlot && (
                    <button
                      type="button"
                      onClick={() => openCropForExistingSlot(img, i, 'web-1-sample-product')}
                      className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full transition cursor-pointer border-0 shadow-sm"
                      title="Crop & Resize to Template Fit"
                      aria-label={`Crop and resize image slot ${i + 1}`}
                    >
                      <Crop className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRefs[i]?.current?.click()}
                    className="p-2 bg-white/15 hover:bg-white/25 text-white rounded-full transition cursor-pointer border-0"
                    title="Replace Image"
                    aria-label={`Replace image slot ${i + 1}`}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeProductImageSlot(i)}
                    className="p-2 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition cursor-pointer border-0"
                    title="Delete Image"
                    aria-label={`Delete image slot ${i + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {openCropForExistingSlot && (
                  <button
                    type="button"
                    onClick={() => openCropForExistingSlot(img, i, 'web-1-sample-product')}
                    className="md:hidden absolute bottom-1.5 right-1.5 px-2 py-1 rounded-lg bg-slate-900/85 text-white text-[9px] font-bold flex items-center gap-1 cursor-pointer border-0"
                  >
                    <Crop className="w-3 h-3" /> Crop
                  </button>
                )}
              </>
            ) : (
              <div className="text-center p-3">
                <div className="flex flex-col items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md font-sans">{t('slot')} {i + 1}</span>
                  <div className="flex items-center gap-1 mt-1">
                    {isAdminCameraEnabled && (
                      <button 
                        type="button"
                        onClick={() => startCamera(i)}
                        className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg transition cursor-pointer border-0"
                        title="Live Capture & Crop"
                      >
                        <Camera className="w-4.5 h-4.5" />
                      </button>
                    )}
                    <button 
                      type="button"
                      onClick={() => fileInputRefs[i]?.current?.click()}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer border-0"
                      title="Upload & Crop / Resize"
                    >
                      <Upload className="w-4.5 h-4.5" />
                    </button>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-1 leading-normal font-sans">
                    Auto-opens Crop &amp; Resize ({activeSpec.productCardRatio})
                  </p>
                </div>
              </div>
            )}

            <input 
              type="file" 
              ref={fileInputRefs[i]}
              accept="image/*"
              onChange={(e) => handleImageFileChange(e, i, 'web-1-sample-product')}
              className="hidden" 
            />
          </div>
        ))}
      </div>
    </div>
  );
};
