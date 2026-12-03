import React from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  Sparkles,
  Maximize2,
  AlertCircle
} from 'lucide-react';

interface CropCanvasStageProps {
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  targetWidth: number;
  targetHeight: number;
  currentRatioText: string;
  loadError: string | null;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  fillMode: 'cover_zero_blank' | 'fit_studio';
  flipH: boolean;
  setFlipH: React.Dispatch<React.SetStateAction<boolean>>;
  setRotation: React.Dispatch<React.SetStateAction<number>>;
  autoTrimStatus: string | null;
  onAutoTrim: () => void;
  onResetFit: () => void;
  onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp: () => void;
}

export const CropCanvasStage: React.FC<CropCanvasStageProps> = ({
  previewCanvasRef,
  targetWidth,
  targetHeight,
  currentRatioText,
  loadError,
  zoom,
  setZoom,
  fillMode,
  flipH,
  setFlipH,
  setRotation,
  autoTrimStatus,
  onAutoTrim,
  onResetFit,
  onPointerDown,
  onPointerMove,
  onPointerUp
}) => {
  return (
    <div className="lg:col-span-7 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <span className="font-bold flex items-center gap-1.5">
          <Maximize2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          Drag image to reposition inside frame
        </span>
        <span className="font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
          {targetWidth}×{targetHeight}px ({currentRatioText})
        </span>
      </div>

      {/* Canvas Stage with Rule of Thirds Grid */}
      <div className="bg-slate-900 rounded-2xl p-4 flex items-center justify-center min-h-[280px] sm:min-h-[360px] relative overflow-hidden border border-slate-800">
        {loadError ? (
          <div className="text-center text-rose-300 space-y-2 max-w-sm p-4">
            <AlertCircle className="w-8 h-8 mx-auto text-rose-400" />
            <p className="text-xs font-medium">{loadError}</p>
          </div>
        ) : (
          <div className="relative inline-flex items-center justify-center shadow-2xl ring-2 ring-emerald-400/80 rounded-lg overflow-hidden">
            <canvas
              ref={previewCanvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="max-h-[320px] sm:max-h-[380px] w-auto max-w-full cursor-grab active:cursor-grabbing touch-none select-none block"
            />
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-white/20" />
              <div className="border-r border-b border-white/20" />
              <div className="border-b border-white/20" />
              <div className="border-r border-b border-white/20" />
              <div className="border-r border-b border-white/20" />
              <div className="border-b border-white/20" />
              <div className="border-r border-white/20" />
              <div className="border-r border-white/20" />
              <div />
            </div>
          </div>
        )}
      </div>

      {/* Quick Manipulation Toolbar */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 space-y-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setZoom(z => Math.max(fillMode === 'fit_studio' ? 0.5 : 1, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={fillMode === 'fit_studio' ? 0.5 : 1}
            max={3.5}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Image zoom level"
            className="flex-1 accent-emerald-700 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => setZoom(z => Math.min(3.5, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-bold text-slate-700 w-12 text-right">
            {zoom.toFixed(2)}x
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRotation(r => (r + 270) % 360)}
            className="px-2.5 py-1.5 text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> -90°
          </button>
          <button
            type="button"
            onClick={() => setRotation(r => (r + 90) % 360)}
            className="px-2.5 py-1.5 text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-lg flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" /> +90°
          </button>
          <button
            type="button"
            onClick={() => setFlipH(f => !f)}
            className={`px-2.5 py-1.5 text-[11px] font-bold border rounded-lg flex items-center gap-1 cursor-pointer ${
              flipH
                ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" /> Flip
          </button>
          <button
            type="button"
            onClick={onAutoTrim}
            className="px-2.5 py-1.5 text-[11px] font-bold bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-lg flex items-center gap-1 cursor-pointer"
            title="Automatically detect and remove blank white or transparent padding around product"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Auto-Trim Blank Space
          </button>
          <button
            type="button"
            onClick={onResetFit}
            className="px-2.5 py-1.5 text-[11px] font-bold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer ml-auto"
          >
            Reset Fit
          </button>
        </div>

        {autoTrimStatus && (
          <p className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
            {autoTrimStatus}
          </p>
        )}
      </div>
    </div>
  );
};
