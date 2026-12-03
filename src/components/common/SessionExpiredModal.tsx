import React from 'react';
import { Clock, ShieldAlert, ArrowRight, X } from 'lucide-react';

interface SessionExpiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginAgain?: () => void;
}

export function SessionExpiredModal({ isOpen, onClose, onLoginAgain }: SessionExpiredModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 text-left space-y-4 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-50 rounded-2xl text-amber-600 shrink-0">
            <Clock className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">Session Inactivity Timeout</h3>
            <p className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Security Protection</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Your session has automatically expired due to inactivity. In accordance with security standards, the browser session is not kept live and previous dirty page states have been purged.
        </p>

        <div className="pt-2 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer text-center"
          >
            Dismiss
          </button>
          {onLoginAgain && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onLoginAgain();
              }}
              className="flex-1 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition cursor-pointer text-center flex items-center justify-center gap-1.5"
            >
              <span>Sign In Again</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
