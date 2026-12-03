import React from 'react';
import { Lock, Trash2 } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { AdminViewMode } from '../../../types/configSubtypes';
import { isTabVisibleInAdminViewMode, isTabEnabledBySubscription } from '../../../utils/adminViewMode';

interface SidebarFooterProps {
  superAdminOnly: boolean;
  db: StoreDatabase;
  purgeUnusedImages: () => void;
  onLogout?: () => void;
  t?: (key: string) => string;
  effectiveViewMode?: AdminViewMode;
}

export const SidebarFooter: React.FC<SidebarFooterProps> = ({
  superAdminOnly,
  db,
  purgeUnusedImages,
  onLogout,
  t,
  effectiveViewMode = 'basic'
}) => {
  if (superAdminOnly) {
    return (
      <div className="p-4 border-t border-slate-800 bg-slate-950/60 text-left space-y-2">
        <div className="flex items-center justify-between text-[10px] text-indigo-300 font-bold uppercase">
          <span>Security Authority</span>
          <span className="text-emerald-400 font-black">L0 ROOT</span>
        </div>
        <p className="text-[10px] text-slate-400 leading-tight">
          Super admin session authorized with root service credentials.
        </p>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="w-full bg-slate-800 hover:bg-rose-950 text-rose-300 border border-slate-700 hover:border-rose-800 text-[10px] py-1.5 rounded-md font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3 h-3 text-rose-400" />
            Exit Service Console
          </button>
        )}
      </div>
    );
  }

  const uploadedCount = (db.config?.uploadedImages || []).length;
  const canShowMediaActions =
    isTabVisibleInAdminViewMode('cloudinary', effectiveViewMode) &&
    isTabEnabledBySubscription('cloudinary', db.config);

  return (
    <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-left">
      <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase mb-2">
        <span>{t?.('cloud_storage') || 'Cloud Storage'}</span>
        <span className="text-emerald-400 font-black">{uploadedCount} / 20 {t?.('assets_unit') || 'Assets'}</span>
      </div>
      <div className={`h-1 w-full bg-slate-800 rounded-full overflow-hidden ${canShowMediaActions ? 'mb-3' : ''}`}>
        <div 
          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500" 
          style={{ width: `${Math.min(100, (uploadedCount / 20) * 100)}%` }}
        />
      </div>
      {canShowMediaActions && (
        <button 
          type="button"
          onClick={purgeUnusedImages}
          className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] py-1.5 rounded-md font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border-0"
        >
          <Trash2 className="w-3 h-3 text-emerald-400" />
          {t?.('purge_unused_assets') || 'Purge Unused Assets'}
        </button>
      )}
    </div>
  );
};
