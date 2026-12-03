import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw, CheckCircle2 } from 'lucide-react';

interface NetworkConnectivityNotifierProps {
  onReconnected?: () => void;
}

export function NetworkConnectivityNotifier({ onReconnected }: NetworkConnectivityNotifierProps) {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [showRestoredNotice, setShowRestoredNotice] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowRestoredNotice(true);
      if (onReconnected) {
        onReconnected();
      }
      const timer = setTimeout(() => {
        setShowRestoredNotice(false);
      }, 4500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowRestoredNotice(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [onReconnected]);

  const handleManualCheck = async () => {
    setIsChecking(true);
    try {
      const res = await fetch(`/api/health?_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        setIsOnline(true);
        setShowRestoredNotice(true);
        if (onReconnected) onReconnected();
        setTimeout(() => setShowRestoredNotice(false), 4000);
      } else {
        setIsOnline(false);
      }
    } catch {
      setIsOnline(false);
    } finally {
      setIsChecking(false);
    }
  };

  // If online and not showing restored banner, render nothing
  if (isOnline && !showRestoredNotice) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-3 left-1/2 -translate-x-1/2 z-50 max-w-xl w-[92%] sm:w-auto px-4 py-2.5 rounded-2xl shadow-xl border flex items-center gap-3 transition-all duration-300 animate-in fade-in slide-in-from-top-4 ${
        !isOnline
          ? 'bg-amber-950/95 border-amber-600/80 text-amber-100 backdrop-blur-md'
          : 'bg-emerald-950/95 border-emerald-600/80 text-emerald-100 backdrop-blur-md'
      }`}
    >
      {!isOnline ? (
        <>
          <div className="p-1.5 bg-amber-800/60 rounded-xl text-amber-300 shrink-0">
            <WifiOff className="w-4 h-4 animate-pulse" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <p className="text-xs font-black tracking-tight text-white">Network Link Disturbed</p>
            <p className="text-[11px] text-amber-200/90 leading-tight">
              Offline state preserved. You stay on your active screen without losing work.
            </p>
          </div>
          <button
            type="button"
            onClick={handleManualCheck}
            disabled={isChecking}
            className="px-2.5 py-1 text-[10px] font-bold bg-amber-800/80 hover:bg-amber-700 text-white rounded-lg transition border border-amber-600/50 cursor-pointer shrink-0 flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
            <span>{isChecking ? 'Checking...' : 'Retry'}</span>
          </button>
        </>
      ) : (
        <>
          <div className="p-1.5 bg-emerald-800/60 rounded-xl text-emerald-300 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-left flex-1 min-w-0">
            <p className="text-xs font-black tracking-tight text-white">Connection Restored</p>
            <p className="text-[11px] text-emerald-200/90 leading-tight">
              Back online. Active screen and session state synchronized.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
