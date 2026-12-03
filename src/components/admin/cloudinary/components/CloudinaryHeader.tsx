import React from 'react';
import { Cloud, Sparkles, Camera, CameraOff, Upload, Layers, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';

interface CloudinaryHeaderProps {
  stats: {
    count: number;
    totalBytes: number;
    limitBytes: number;
    remainingBytes: number;
    percentage: number;
  };
  activeMediaConsoleSubTab: 'cloudinary' | 'unsplash' | 'external_links';
  setActiveMediaConsoleSubTab: (tab: 'cloudinary' | 'unsplash' | 'external_links') => void;
  isAdminCameraEnabled: boolean;
  onToggleAdminCamera: (enabled: boolean) => void;
  onStartCamera: () => void;
  onUploadFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isUploading: boolean;
  t: (key: string) => string;
}

export function CloudinaryHeader({
  stats,
  activeMediaConsoleSubTab,
  setActiveMediaConsoleSubTab,
  isAdminCameraEnabled,
  onToggleAdminCamera,
  onStartCamera,
  onUploadFile,
  isUploading,
  t
}: CloudinaryHeaderProps) {
  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-slate-200/80 shadow-xs mb-4 sm:mb-6">
      <div className="flex flex-col md:flex-row items-center md:items-center justify-between gap-3.5 sm:gap-4 pb-4 sm:pb-6 border-b border-slate-100 text-center md:text-left">
        <div>
          <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-2">
            <span className="p-2 bg-emerald-50 rounded-xl text-emerald-600 shrink-0">
              <Cloud className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <h2 className="text-base sm:text-xl font-black text-slate-800 tracking-tight">
              {t('media_cloud_library') || 'Cloud Media Center'}
            </h2>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium">
            {t('cld_sub')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 sm:gap-2.5 w-full md:w-auto">
          {isAdminCameraEnabled ? (
            <>
              <button
                type="button"
                onClick={onStartCamera}
                className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-900 text-white rounded-xl text-[11px] sm:text-xs font-bold hover:bg-slate-800 transition shadow-xs cursor-pointer border-0"
              >
                <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
                <span>{t('cld_camera')}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleAdminCamera(false)}
                className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer border border-slate-200"
                title="Disable Admin Camera Access"
              >
                <CameraOff className="w-3.5 h-3.5 text-slate-500" />
                <span>Disable Camera</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onToggleAdminCamera(true)}
              className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-100 text-slate-800 hover:bg-slate-200 rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer border border-slate-200"
              title="Enable camera capture for store content images"
            >
              <CameraOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" />
              <span>Enable Camera</span>
            </button>
          )}

          <label className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-emerald-600 text-white rounded-xl text-[11px] sm:text-xs font-bold hover:bg-emerald-700 transition shadow-xs cursor-pointer border-0">
            <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>{isUploading ? t('cld_uploading') : t('cld_upload_asset')}</span>
            <input type="file" accept="image/*" onChange={onUploadFile} className="hidden" disabled={isUploading} />
          </label>
        </div>
      </div>

      {/* Storage usage bar */}
      <div className="mt-3.5 sm:mt-4 pt-1 sm:pt-2">
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-1.5 text-[11px] sm:text-xs font-bold mb-1.5 text-center sm:text-left">
          <span className="text-slate-600 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {t('cld_storage_capacity')} ({stats.count} {t('cld_assets_unit')})
          </span>
          <span className="text-slate-500">
            {(stats.totalBytes / (1024 * 1024)).toFixed(1)} MB / {(stats.limitBytes / (1024 * 1024)).toFixed(0)} MB ({stats.percentage.toFixed(0)}%)
          </span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${stats.percentage > 85 ? 'bg-rose-500' : stats.percentage > 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ width: `${stats.percentage}%` }}
          />
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 mt-4 sm:mt-6 bg-slate-100/80 p-1.5 rounded-xl sm:rounded-2xl w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setActiveMediaConsoleSubTab('cloudinary')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer border-0 ${
            activeMediaConsoleSubTab === 'cloudinary' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          {t('cld_repo_tab')}
        </button>

        <button
          type="button"
          onClick={() => setActiveMediaConsoleSubTab('unsplash')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer border-0 ${
            activeMediaConsoleSubTab === 'unsplash' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-500" />
          {t('cld_unsplash_tab')}
        </button>

        <button
          type="button"
          onClick={() => setActiveMediaConsoleSubTab('external_links')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition cursor-pointer border-0 ${
            activeMediaConsoleSubTab === 'external_links' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LinkIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-500" />
          {t('cld_external_links_tab')}
        </button>
      </div>
    </div>
  );
}
