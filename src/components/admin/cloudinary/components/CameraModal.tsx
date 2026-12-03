import React from 'react';
import { Camera, X, Check, RefreshCw } from 'lucide-react';

interface CameraModalProps {
  mediaCameraActive: boolean;
  mediaCameraStreamActive: boolean;
  capturedImageBase64: string | null;
  capturedNameInput: string;
  setCapturedNameInput: (val: string) => void;
  mediaVideoRef: React.RefObject<HTMLVideoElement | null>;
  mediaCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  onActivateStream: () => void;
  onCapture: () => void;
  onRetake: () => void;
  onSaveCaptured: () => void;
  onClose: () => void;
  isUploading: boolean;
  t?: (key: string) => string;
}

export function CameraModal({
  mediaCameraActive,
  mediaCameraStreamActive,
  capturedImageBase64,
  capturedNameInput,
  setCapturedNameInput,
  mediaVideoRef,
  mediaCanvasRef,
  onActivateStream,
  onCapture,
  onRetake,
  onSaveCaptured,
  onClose,
  isUploading,
  t = (k: string) => k
}: CameraModalProps) {
  if (!mediaCameraActive) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl relative">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-black text-slate-800">{t('cld_cam_title')}</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="my-4 aspect-video bg-slate-900 rounded-2xl overflow-hidden relative flex items-center justify-center">
          {capturedImageBase64 ? (
            <img src={capturedImageBase64} alt={t('cld_cam_captured_alt')} className="w-full h-full object-contain" />
          ) : !mediaCameraStreamActive ? (
            <div className="flex flex-col items-center justify-center p-6 gap-3 w-full h-full text-white">
              <div className="p-3 bg-emerald-500/20 rounded-2xl text-emerald-400">
                <Camera className="w-8 h-8" />
              </div>
              <p className="text-xs text-slate-300 text-center max-w-xs font-sans">
                Camera access is paused. Click below to activate your camera.
              </p>
              <button
                type="button"
                onClick={onActivateStream}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer border-0 flex items-center gap-2 font-sans"
              >
                <Camera className="w-4 h-4" /> Use Camera
              </button>
            </div>
          ) : (
            <video ref={mediaVideoRef as any} autoPlay playsInline muted className="w-full h-full object-cover" />
          )}
          <canvas ref={mediaCanvasRef as any} className="hidden" />
        </div>

        {capturedImageBase64 ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_cam_photo_title')}</label>
              <input
                type="text"
                value={capturedNameInput}
                onChange={(e) => setCapturedNameInput(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onRetake}
                className="flex-1 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 border-0 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" /> {t('cld_cam_retake')}
              </button>
              <button
                type="button"
                onClick={onSaveCaptured}
                disabled={isUploading}
                className="flex-1 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 border-0 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" /> {isUploading ? t('cld_uploading') : t('cld_cam_save_asset')}
              </button>
            </div>
          </div>
        ) : mediaCameraStreamActive ? (
          <button
            type="button"
            onClick={onCapture}
            className="w-full py-2.5 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-slate-800 border-0 cursor-pointer flex items-center justify-center gap-2 font-sans"
          >
            <Camera className="w-4 h-4 text-emerald-400" /> {t('cld_cam_capture_photo')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
