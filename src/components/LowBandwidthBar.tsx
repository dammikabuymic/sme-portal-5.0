import React, { useState, useEffect } from 'react';
import { 
  Zap, Wifi, WifiOff, RefreshCw, Smartphone, Layers, 
  HelpCircle, CheckCircle2, AlertTriangle, X, Shield, ArrowRight, Signal
} from 'lucide-react';
import { 
  getIsLowBandwidthMode, setIsLowBandwidthMode, getNetworkQuality, 
  getOfflineQueue, flushOfflineQueue, NetworkQuality, OfflineAction 
} from '../utils/lowBandwidthHelper';
import { tPublic } from '../utils/translations';

interface LowBandwidthBarProps {
  db?: any;
  onSaveDb?: (newDb: any) => void;
  lang?: 'en' | 'si' | 'ta';
  isAdminMode?: boolean;
}

export default function LowBandwidthBar({
  db,
  onSaveDb,
  lang = 'en',
  isAdminMode = false
}: LowBandwidthBarProps) {
  const [isLowBandwidth, setIsLowBandwidth] = useState<boolean>(getIsLowBandwidthMode());
  const [networkQuality, setNetworkQuality] = useState<NetworkQuality>(getNetworkQuality());
  const [offlineQueue, setOfflineQueue] = useState<OfflineAction[]>(getOfflineQueue());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Sync state on load & listen to events
  useEffect(() => {
    const handleNetworkChange = () => {
      setNetworkQuality(getNetworkQuality());
    };

    const handleQueueChange = (e: any) => {
      setOfflineQueue(e.detail || getOfflineQueue());
    };

    const handleBandwidthChange = (e: any) => {
      setIsLowBandwidth(e.detail);
    };

    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);
    window.addEventListener('offlineQueueUpdated', handleQueueChange);
    window.addEventListener('lowBandwidthChanged', handleBandwidthChange);

    // Event-driven listener on Network Information API if supported
    const conn = (navigator as any)?.connection;
    if (conn && typeof conn.addEventListener === 'function') {
      conn.addEventListener('change', handleNetworkChange);
    }

    // Passive low-frequency fallback check (30 seconds instead of rapid 5s polling)
    const interval = setInterval(() => {
      setNetworkQuality(getNetworkQuality());
    }, 30000);

    return () => {
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleNetworkChange);
      window.removeEventListener('offlineQueueUpdated', handleQueueChange);
      window.removeEventListener('lowBandwidthChanged', handleBandwidthChange);
      if (conn && typeof conn.removeEventListener === 'function') {
        conn.removeEventListener('change', handleNetworkChange);
      }
      clearInterval(interval);
    };
  }, []);

  const handleToggleBandwidth = (enable: boolean) => {
    setIsLowBandwidth(enable);
    setIsLowBandwidthMode(enable);
    setToastMsg(enable 
      ? '⚡ Low Bandwidth (Data Saver) Active. Heavy media disabled for fast remote performance.' 
      : '✨ High-Definition Media Mode Restored.'
    );
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleManualSync = async () => {
    if (!db) return;
    setIsSyncing(true);
    try {
      const { syncedCount, errors } = await flushOfflineQueue(onSaveDb || (() => {}), db);
      if (syncedCount > 0) {
        setToastMsg(`✅ Successfully synchronized ${syncedCount} queued action(s) to cloud database!`);
      } else {
        setToastMsg('ℹ️ All local offline data is up-to-date.');
      }
    } catch (e) {
      setToastMsg('⚠️ Sync failed. Please verify your connection.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setToastMsg(null), 4000);
    }
  };

  // Render bar only when bandwidth is low, network is slow/offline, offline items are queued, or modal is open
  const shouldBeVisible = isLowBandwidth || networkQuality !== 'online_fast' || offlineQueue.length > 0 || showSettingsDrawer;

  if (!shouldBeVisible) {
    return (
      <>
        {toastMsg && (
          <div className="fixed bottom-20 right-4 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2.5 animate-slide-up max-w-sm">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{toastMsg}</span>
            <button onClick={() => setToastMsg(null)} className="ml-auto text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {/* Sticky Top Status & Low-Bandwidth Controller */}
      <div className={`w-full text-xs font-semibold py-1.5 px-3 border-b flex items-center justify-between gap-2 transition-all z-50 ${
        isLowBandwidth 
          ? 'bg-amber-950 text-amber-200 border-amber-800/80 shadow-inner' 
          : networkQuality === 'offline'
          ? 'bg-rose-950 text-rose-200 border-rose-800'
          : networkQuality === 'online_slow'
          ? 'bg-slate-900 text-amber-300 border-slate-800'
          : 'bg-slate-900 text-slate-300 border-slate-800'
      }`}>
        {/* Left: Network Indicator & Low Bandwidth Badge */}
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          {networkQuality === 'offline' ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-black uppercase">
              <WifiOff className="w-3 h-3 text-rose-400 animate-pulse" />
              {tPublic('offline_mode', lang)}
            </span>
          ) : networkQuality === 'online_slow' ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-black uppercase">
              <Signal className="w-3 h-3 text-amber-400" />
              {tPublic('slow_signal', lang)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black uppercase">
              <Wifi className="w-3 h-3 text-emerald-400" />
              {tPublic('online_wifi', lang)}
            </span>
          )}

          <div className="h-3 w-[1px] bg-slate-700 mx-0.5 hidden sm:block" />

          {/* Low Bandwidth Mode Label */}
          <button
            onClick={() => handleToggleBandwidth(!isLowBandwidth)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
              isLowBandwidth 
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 font-black shadow-3xs' 
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
            }`}
            title={tPublic('enable_data_saver', lang)}
          >
            <Zap className={`w-3 h-3 ${isLowBandwidth ? 'text-slate-950 fill-slate-950' : 'text-amber-400'}`} />
            {isLowBandwidth ? `⚡ ${tPublic('data_saver_on', lang)}` : `⚡ ${tPublic('enable_data_saver', lang)}`}
          </button>
        </div>

        {/* Right: Offline Queue Indicator & Settings Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Pending Sync Queue */}
          {offlineQueue.length > 0 && (
            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold transition cursor-pointer shadow-3xs"
            >
              <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{offlineQueue.length} Queued Sync</span>
            </button>
          )}

          <button
            onClick={() => setShowSettingsDrawer(true)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="Data Saver & Remote Access Options"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Floating Alert Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 right-4 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2.5 animate-slide-up max-w-sm">
          <Zap className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="ml-auto text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Data Saver & Remote Access Settings Drawer Modal */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-scale-up text-left">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Low-Bandwidth & Remote SME Engine</h3>
                  <p className="text-[10px] text-slate-500 font-medium">Optimized for rural regions, 2G/3G & offline field staff</p>
                </div>
              </div>
              <button 
                onClick={() => setShowSettingsDrawer(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-600">
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <span>Data Saver Status</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${isLowBandwidth ? 'bg-amber-100 text-amber-900' : 'bg-slate-200 text-slate-700'}`}>
                    {isLowBandwidth ? 'ACTIVE (Low Payload)' : 'INACTIVE (Full HD)'}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  When Data Saver is active, high-resolution product media is replaced with inline vector graphics, heavy animations are disabled, and all administrative requests are cached locally for zero byte consumption.
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">Remote Access Modes Supported:</h4>
                <ul className="space-y-2 text-[11px]">
                  <li className="flex items-start gap-2 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-100 text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Public Storefront Access:</strong> Lightweight text-first product listings, 1-tap WhatsApp SMS inquiry ordering (0KB backend traffic).
                    </div>
                  </li>
                  <li className="flex items-start gap-2 bg-sky-50/60 p-2.5 rounded-xl border border-sky-100 text-sky-900">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Customer Dashboard Access:</strong> Mobile order status tracking, saved digital receipts, and low-signal SMS receipt generator.
                    </div>
                  </li>
                  <li className="flex items-start gap-2 bg-indigo-50/60 p-2.5 rounded-xl border border-indigo-100 text-indigo-900">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Admin & Warehouse Console:</strong> Quick mobile stock adjustments, status changers, and offline order queuing for field operators.
                    </div>
                  </li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleToggleBandwidth(!isLowBandwidth);
                  }}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                    isLowBandwidth 
                      ? 'bg-slate-900 hover:bg-slate-800 text-white' 
                      : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  {isLowBandwidth ? 'Disable Data Saver' : 'Enable 85% Data Saver'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
