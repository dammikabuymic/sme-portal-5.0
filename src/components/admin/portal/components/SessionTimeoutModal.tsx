import React from 'react';
import { ShieldAlert, RefreshCw, LogOut, Clock } from 'lucide-react';

interface SessionTimeoutModalProps {
  countdownSeconds: number;
  totalWarningSeconds?: number;
  isExtending?: boolean;
  onStayLoggedIn: () => void;
  onLogout?: () => void;
  t?: (key: string) => string;
}

export function SessionTimeoutModal({
  countdownSeconds,
  totalWarningSeconds = 60,
  isExtending = false,
  onStayLoggedIn,
  onLogout,
  t,
}: SessionTimeoutModalProps) {
  const percentage = Math.max(0, Math.min(100, (countdownSeconds / totalWarningSeconds) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[110] flex items-center justify-center p-4 text-left animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-6 shadow-2xl border border-slate-200 relative overflow-hidden">
        {/* Animated Countdown Progress Bar at top edge */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-100">
          <div
            className={`h-full transition-all duration-1000 ease-linear ${
              countdownSeconds <= 15 ? 'bg-rose-500' : 'bg-amber-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="flex items-start justify-between">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center border border-amber-200/80 shadow-xs">
            <ShieldAlert className="w-6 h-6" />
          </div>

          {/* Countdown badge */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black border transition-colors ${
              countdownSeconds <= 15
                ? 'bg-rose-50 border-rose-200 text-rose-600 animate-pulse'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{t?.('expires_in_prefix') || 'Expires in'} {countdownSeconds}s</span>
          </div>
        </div>

        <div className="space-y-2">
          <h3 id="session-timeout-title" className="text-xl font-black text-slate-900 tracking-tight">
            {t?.('security_inactivity_alert') || 'Security Inactivity Alert'}
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            {t?.('session_timeout_desc_1') || 'Your admin console session has been inactive. For session security, it will automatically end in'}{' '}
            <strong className="text-slate-800 font-bold">{countdownSeconds} {t?.('seconds_unit') || 'seconds'}</strong>{' '}
            {t?.('session_timeout_desc_2') || 'unless you confirm your active presence.'}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 text-xs text-slate-600 space-y-1">
          <div className="font-bold text-slate-700">{t?.('protecting_store_data') || 'Protecting Sensitive Store Data'}</div>
          <p className="text-[11px] text-slate-500">
            {t?.('protecting_store_data_desc') || 'Unattended consoles automatically sign out to prevent unauthorized access to customer records and financial ledgers.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onStayLoggedIn}
            disabled={isExtending}
            className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 px-4 rounded-xl transition cursor-pointer flex items-center justify-center gap-2 shadow-md active:scale-98 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isExtending ? 'animate-spin' : ''}`} />
            <span>{isExtending ? (t?.('refreshing_token') || 'Refreshing Token...') : (t?.('keep_session_active') || 'Keep Session Active')}</span>
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              disabled={isExtending}
              className="px-4 py-3 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 border border-slate-200 hover:border-rose-200 active:scale-98"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t?.('sign_out') || 'Sign Out'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
