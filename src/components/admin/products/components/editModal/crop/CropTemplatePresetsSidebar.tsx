import React from 'react';
import { Lock, Unlock, LayoutGrid } from 'lucide-react';
import {
  ALL_TEMPLATE_IMAGE_SPECS,
  CropPreset,
  TemplateImageSpec
} from '../../../../../../utils/image/templateImageSpecs';

export const STUDIO_BG_OPTIONS = [
  { label: 'Pure White', color: '#ffffff' },
  { label: 'Soft Cream', color: '#faf6ea' },
  { label: 'Cool Slate', color: '#f1f5f9' },
  { label: 'Obsidian', color: '#0f172a' }
];

interface CropTemplatePresetsSidebarProps {
  presets: CropPreset[];
  activeSpec: TemplateImageSpec;
  selectedPresetId: string;
  targetWidth: number;
  targetHeight: number;
  lockAspect: boolean;
  setLockAspect: React.Dispatch<React.SetStateAction<boolean>>;
  fillMode: 'cover_zero_blank' | 'fit_studio';
  setFillMode: (mode: 'cover_zero_blank' | 'fit_studio') => void;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  studioBg: string;
  setStudioBg: (color: string) => void;
  outputFormat: 'image/jpeg' | 'image/webp' | 'image/png';
  setOutputFormat: (fmt: 'image/jpeg' | 'image/webp' | 'image/png') => void;
  onSelectPreset: (preset: CropPreset) => void;
  onWidthChange: (w: number) => void;
  onHeightChange: (h: number) => void;
}

export const CropTemplatePresetsSidebar: React.FC<CropTemplatePresetsSidebarProps> = ({
  presets,
  activeSpec,
  selectedPresetId,
  targetWidth,
  targetHeight,
  lockAspect,
  setLockAspect,
  fillMode,
  setFillMode,
  setZoom,
  studioBg,
  setStudioBg,
  outputFormat,
  setOutputFormat,
  onSelectPreset,
  onWidthChange,
  onHeightChange
}) => {
  return (
    <div className="lg:col-span-5 space-y-4">
      <div className="space-y-2">
        <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5 text-emerald-700" />
          Recommended Template Sizes
        </label>
        <div className="grid grid-cols-1 gap-1.5">
          {presets.map(preset => {
            const isSelected = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">{preset.label}</span>
                    {preset.isRecommended && (
                      <span className="text-[9px] font-black uppercase bg-emerald-700 text-white px-1.5 py-0.5 rounded">
                        Active Template
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5 break-words">{preset.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-mono font-extrabold text-slate-800 block">{preset.ratioLabel}</span>
                  <span className="text-[10px] font-mono text-slate-500">{preset.width}×{preset.height}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
            Output Resize Dimensions (px)
          </span>
          <button
            type="button"
            onClick={() => setLockAspect(l => !l)}
            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 cursor-pointer ${
              lockAspect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {lockAspect ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            {lockAspect ? 'Ratio Locked' : 'Free Resize'}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Width (px)</label>
            <input
              type="number"
              min={120}
              max={2400}
              value={targetWidth}
              onChange={(e) => onWidthChange(Number(e.target.value))}
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Height (px)</label>
            <input
              type="number"
              min={120}
              max={2400}
              value={targetHeight}
              onChange={(e) => onHeightChange(Number(e.target.value))}
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>
        </div>
      </div>

      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
        <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider block">
          Box Fill Mode &amp; Export Format
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setFillMode('cover_zero_blank');
              setZoom(z => Math.max(1, z));
            }}
            className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border text-center cursor-pointer transition ${
              fillMode === 'cover_zero_blank'
                ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Fill Box (Zero Blank Space)
          </button>
          <button
            type="button"
            onClick={() => setFillMode('fit_studio')}
            className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border text-center cursor-pointer transition ${
              fillMode === 'fit_studio'
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Zoom Out + Studio Fill
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500">Backdrop:</span>
            {STUDIO_BG_OPTIONS.map(opt => (
              <button
                key={opt.color}
                type="button"
                onClick={() => setStudioBg(opt.color)}
                title={opt.label}
                className={`w-5 h-5 rounded-full border cursor-pointer ${
                  studioBg === opt.color ? 'ring-2 ring-emerald-600 border-slate-900 scale-110' : 'border-slate-300'
                }`}
                style={{ backgroundColor: opt.color }}
              />
            ))}
          </div>

          <select
            value={outputFormat}
            onChange={(e) => setOutputFormat(e.target.value as any)}
            aria-label="Export image format"
            className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
          >
            <option value="image/jpeg">JPEG (Fast Web)</option>
            <option value="image/webp">WebP (Compact)</option>
            <option value="image/png">PNG (Lossless)</option>
          </select>
        </div>
      </div>

      <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl space-y-1.5">
        <span className="text-[10px] font-extrabold text-emerald-900 uppercase tracking-wider block">
          All 10 Templates Edge-to-Edge Fit
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px] text-emerald-950">
          {ALL_TEMPLATE_IMAGE_SPECS.map(spec => {
            const isCurrent = spec.templateKey === activeSpec.templateKey;
            return (
              <div
                key={spec.templateKey}
                className={`flex items-center justify-between gap-2 px-2 py-1 rounded-md ${
                  isCurrent ? 'bg-emerald-700 text-white font-bold' : 'bg-white/80 text-slate-700'
                }`}
              >
                <span className="break-words">#{spec.templateNumber} {spec.templateLabel.split(' ')[0]}</span>
                <span className="font-mono shrink-0">{spec.productCardRatio}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
