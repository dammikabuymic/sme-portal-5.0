import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Crop, Check } from 'lucide-react';
import {
  CropPreset,
  getTemplateImagePresets,
  getTemplateRecommendedProductSpec,
  calculateCoverDrawRect,
  detectContentTrimBounds
} from '../../../../../utils/image/templateImageSpecs';
import { CropCanvasStage } from './crop/CropCanvasStage';
import { CropTemplatePresetsSidebar } from './crop/CropTemplatePresetsSidebar';

export interface ProductImageCropResizeModalProps {
  isOpen: boolean;
  imageSrc: string;
  activeLayout?: string;
  mode?: 'product' | 'category';
  slotLabel?: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void | Promise<void>;
}

export const ProductImageCropResizeModal: React.FC<ProductImageCropResizeModalProps> = ({
  isOpen,
  imageSrc,
  activeLayout,
  mode = 'product',
  slotLabel,
  onCancel,
  onConfirm
}) => {
  const presets = React.useMemo(() => getTemplateImagePresets(activeLayout, mode), [activeLayout, mode]);
  const activeSpec = React.useMemo(() => getTemplateRecommendedProductSpec(activeLayout), [activeLayout]);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(presets[0]?.id || 'preset-1-1');
  const [targetWidth, setTargetWidth] = useState<number>(presets[0]?.width || 800);
  const [targetHeight, setTargetHeight] = useState<number>(presets[0]?.height || 800);
  const [lockAspect, setLockAspect] = useState<boolean>(true);

  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [fillMode, setFillMode] = useState<'cover_zero_blank' | 'fit_studio'>('cover_zero_blank');
  const [studioBg, setStudioBg] = useState<string>('#ffffff');
  const [outputFormat, setOutputFormat] = useState<'image/jpeg' | 'image/webp' | 'image/png'>('image/jpeg');

  const [workingSrc, setWorkingSrc] = useState<string>(imageSrc);
  const [imgMeta, setImgMeta] = useState<{ w: number; h: number } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [autoTrimStatus, setAutoTrimStatus] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState<boolean>(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    startOffX: 0,
    startOffY: 0
  });

  useEffect(() => {
    if (!isOpen) return;
    const defaultPreset = presets[0];
    setSelectedPresetId(defaultPreset?.id || 'preset-1-1');
    setTargetWidth(defaultPreset?.width || 800);
    setTargetHeight(defaultPreset?.height || 800);
    setLockAspect(true);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
    setFlipH(false);
    setFillMode('cover_zero_blank');
    setAutoTrimStatus(null);
    setLoadError(null);
    setWorkingSrc(imageSrc);
  }, [isOpen, imageSrc, presets]);

  useEffect(() => {
    if (!isOpen || !workingSrc) return;
    let cancelled = false;
    const img = new Image();
    if (!workingSrc.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      setImgMeta({ w: img.naturalWidth || img.width, h: img.naturalHeight || img.height });
      setLoadError(null);
    };
    img.onerror = () => {
      if (cancelled) return;
      setLoadError('Unable to load image into crop canvas. External image server may block cross-origin editing.');
    };
    img.src = workingSrc;

    return () => {
      cancelled = true;
    };
  }, [isOpen, workingSrc]);

  const effectiveSourceDims = React.useMemo(() => {
    if (!imgMeta) return { w: 800, h: 800 };
    const isQuarterTurn = rotation === 90 || rotation === 270;
    return isQuarterTurn ? { w: imgMeta.h, h: imgMeta.w } : imgMeta;
  }, [imgMeta, rotation]);

  const renderCanvas = useCallback(
    (canvas: HTMLCanvasElement, outW: number, outH: number) => {
      const img = imgRef.current;
      if (!img || !imgMeta) return;

      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.fillStyle = studioBg;
      ctx.fillRect(0, 0, outW, outH);

      const allowShrink = fillMode === 'fit_studio';
      const rect = calculateCoverDrawRect(
        effectiveSourceDims.w,
        effectiveSourceDims.h,
        outW,
        outH,
        zoom,
        offsetX,
        offsetY,
        allowShrink
      );

      const centerX = rect.drawX + rect.drawW / 2;
      const centerY = rect.drawY + rect.drawH / 2;

      ctx.save();
      ctx.translate(centerX, centerY);
      if (rotation !== 0) {
        ctx.rotate((rotation * Math.PI) / 180);
      }
      if (flipH) {
        ctx.scale(-1, 1);
      }

      const unrotatedDrawW = rotation === 90 || rotation === 270 ? rect.drawH : rect.drawW;
      const unrotatedDrawH = rotation === 90 || rotation === 270 ? rect.drawW : rect.drawH;
      ctx.drawImage(img, -unrotatedDrawW / 2, -unrotatedDrawH / 2, unrotatedDrawW, unrotatedDrawH);
      ctx.restore();
    },
    [imgMeta, effectiveSourceDims, zoom, offsetX, offsetY, rotation, flipH, fillMode, studioBg]
  );

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !imgMeta) return;
    const maxPreview = 520;
    const ratio = targetWidth / Math.max(1, targetHeight);
    const previewW = ratio >= 1 ? maxPreview : Math.round(maxPreview * ratio);
    const previewH = ratio >= 1 ? Math.round(maxPreview / ratio) : maxPreview;
    renderCanvas(canvas, Math.max(120, previewW), Math.max(120, previewH));
  }, [imgMeta, targetWidth, targetHeight, renderCanvas]);

  const handleSelectPreset = (preset: CropPreset) => {
    setSelectedPresetId(preset.id);
    setTargetWidth(preset.width);
    setTargetHeight(preset.height);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleWidthChange = (nextW: number) => {
    const clamped = Math.max(120, Math.min(2400, Math.round(nextW || 120)));
    if (lockAspect && targetWidth > 0) {
      const ratio = targetHeight / targetWidth;
      setTargetHeight(Math.max(120, Math.min(2400, Math.round(clamped * ratio))));
    }
    setTargetWidth(clamped);
  };

  const handleHeightChange = (nextH: number) => {
    const clamped = Math.max(120, Math.min(2400, Math.round(nextH || 120)));
    if (lockAspect && targetHeight > 0) {
      const ratio = targetWidth / targetHeight;
      setTargetWidth(Math.max(120, Math.min(2400, Math.round(clamped * ratio))));
    }
    setTargetHeight(clamped);
  };

  const handleAutoTrimBlankMargins = () => {
    const img = imgRef.current;
    if (!img || !imgMeta) return;

    try {
      const temp = document.createElement('canvas');
      temp.width = imgMeta.w;
      temp.height = imgMeta.h;
      const ctx = temp.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, temp.width, temp.height);
      const bounds = detectContentTrimBounds(imageData.data, temp.width, temp.height);

      if (!bounds.trimmed) {
        setAutoTrimStatus('No outer white/transparent margins detected — image already fills edge-to-edge.');
        return;
      }

      const trimmedCanvas = document.createElement('canvas');
      trimmedCanvas.width = bounds.w;
      trimmedCanvas.height = bounds.h;
      const tCtx = trimmedCanvas.getContext('2d');
      if (!tCtx) return;
      tCtx.drawImage(temp, bounds.x, bounds.y, bounds.w, bounds.h, 0, 0, bounds.w, bounds.h);
      const trimmedUrl = trimmedCanvas.toDataURL('image/png');
      setWorkingSrc(trimmedUrl);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setAutoTrimStatus(`Trimmed blank margins (${imgMeta.w}×${imgMeta.h} → ${bounds.w}×${bounds.h}px).`);
    } catch {
      setAutoTrimStatus('Auto-trim skipped (cross-origin restriction on external image).');
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      isDragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startOffX: offsetX,
      startOffY: offsetY
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.isDragging) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    const sensitivity = 0.008;
    setOffsetX(Math.max(-1, Math.min(1, dragStateRef.current.startOffX + dx * sensitivity)));
    setOffsetY(Math.max(-1, Math.min(1, dragStateRef.current.startOffY + dy * sensitivity)));
  };

  const handlePointerUp = () => {
    dragStateRef.current.isDragging = false;
  };

  const handleApplyAndUpload = async () => {
    if (!imgRef.current || !imgMeta) return;
    try {
      setIsApplying(true);
      const exportCanvas = document.createElement('canvas');
      renderCanvas(exportCanvas, targetWidth, targetHeight);
      const quality = outputFormat === 'image/png' ? undefined : 0.92;
      const dataUrl = exportCanvas.toDataURL(outputFormat, quality);
      await onConfirm(dataUrl);
    } catch {
      setLoadError('Failed to export cropped image. Ensure source image permits editing.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  const currentRatioText = (() => {
    const activePreset = presets.find(p => p.id === selectedPresetId);
    if (activePreset && activePreset.width === targetWidth && activePreset.height === targetHeight) {
      return activePreset.ratioLabel;
    }
    const r = (targetWidth / Math.max(1, targetHeight)).toFixed(2);
    return `${r}:1`;
  })();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crop and Resize Image for Template"
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 font-sans text-left"
    >
      <div className="modal-container bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[calc(100dvh-1rem)] sm:max-h-[min(92dvh,calc(100dvh-2rem))] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Crop className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="truncate">
                Crop &amp; Resize Image {slotLabel ? `(${slotLabel})` : ''}
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              Active Template: <strong className="text-emerald-800">{activeSpec.templateLabel} (#{activeSpec.templateNumber})</strong> • Recommended: <strong className="font-mono text-slate-800">{activeSpec.recommendedWidth}×{activeSpec.recommendedHeight}px ({activeSpec.productCardRatio})</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition cursor-pointer border-0 bg-transparent shrink-0"
            aria-label="Close crop studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <CropCanvasStage
            previewCanvasRef={previewCanvasRef}
            targetWidth={targetWidth}
            targetHeight={targetHeight}
            currentRatioText={currentRatioText}
            loadError={loadError}
            zoom={zoom}
            setZoom={setZoom}
            fillMode={fillMode}
            flipH={flipH}
            setFlipH={setFlipH}
            setRotation={setRotation}
            autoTrimStatus={autoTrimStatus}
            onAutoTrim={handleAutoTrimBlankMargins}
            onResetFit={() => {
              setFillMode('cover_zero_blank');
              setZoom(1);
              setOffsetX(0);
              setOffsetY(0);
              setRotation(0);
              setFlipH(false);
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          />

          <CropTemplatePresetsSidebar
            presets={presets}
            activeSpec={activeSpec}
            selectedPresetId={selectedPresetId}
            targetWidth={targetWidth}
            targetHeight={targetHeight}
            lockAspect={lockAspect}
            setLockAspect={setLockAspect}
            fillMode={fillMode}
            setFillMode={setFillMode}
            setZoom={setZoom}
            studioBg={studioBg}
            setStudioBg={setStudioBg}
            outputFormat={outputFormat}
            setOutputFormat={setOutputFormat}
            onSelectPreset={handleSelectPreset}
            onWidthChange={handleWidthChange}
            onHeightChange={handleHeightChange}
          />
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500 hidden sm:inline">
            Exports opaque edge-to-edge <strong className="font-mono">{targetWidth}×{targetHeight}px</strong> image so storefront cards have zero blank space.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onCancel}
              disabled={isApplying}
              className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyAndUpload}
              disabled={isApplying || !imgMeta || Boolean(loadError)}
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 shadow-sm"
            >
              <Check className="w-4 h-4" />
              {isApplying ? 'Uploading Fitted Image...' : 'Crop, Resize & Upload'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
