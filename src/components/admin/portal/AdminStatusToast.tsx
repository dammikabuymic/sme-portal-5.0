import React from 'react';
import { Check, ShieldAlert, Sparkles, X } from 'lucide-react';

interface AdminStatusToastProps {
  statusMsg: { text: string; type: 'success' | 'error' } | null;
  onClose: () => void;
  previewLayout?: string | null;
  onClearPreview?: () => void;
  t?: (key: string) => string;
}

export default function AdminStatusToast({
  statusMsg,
  onClose,
  previewLayout,
  onClearPreview,
  t
}: AdminStatusToastProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  return (
    <>
      {/* FLOATING PREVIEW NOTIFICATION BANNER */}
      {previewLayout && (
        <div className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between shadow-md z-50 animate-fade-in sticky top-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
            <span>
              {tr('live_preview_active_msg', 'LIVE PREVIEW ACTIVE: Previewing Style')} '<strong>{previewLayout}</strong>'. {tr('live_preview_switch_hint', 'Switch to storefront to view it live!')}
            </span>
          </div>
          {onClearPreview && (
            <button
              onClick={onClearPreview}
              className="bg-white/20 hover:bg-white/30 text-white px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition cursor-pointer"
            >
              {tr('cancel_preview_btn', 'Cancel Preview')}
            </button>
          )}
        </div>
      )}

      {/* TOAST NOTIFICATION MESSAGE */}
      {statusMsg && (
        <div className="fixed top-5 right-5 z-50 animate-slide-down">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-3 max-w-md ${
              statusMsg.type === 'success'
                ? 'bg-slate-900 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-950 text-rose-200 border-rose-500/40'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <Check className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <span className="text-xs font-bold leading-normal">{statusMsg.text}</span>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg ml-auto transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
