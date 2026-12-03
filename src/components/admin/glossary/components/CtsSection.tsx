import React from 'react';
import { RefreshCw, CheckCircle2, XCircle, CloudCog } from 'lucide-react';
import { StoreDatabase } from '../../../../types';

interface CtsSectionProps {
  db: StoreDatabase;
  ctsOnline: boolean | null;
  isSyncing: boolean;
  onCheckHealth: () => void;
  onSyncNow: () => void;
  t?: (key: string) => string;
}

export function CtsSection({
  db,
  ctsOnline,
  isSyncing,
  onCheckHealth,
  onSyncNow,
  t = (k) => k
}: CtsSectionProps) {
  const syncState = (db as any).translationSyncState || {};

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">
            {t('cts_health_title') || 'Central Translation Service (CTS) Health'}
          </h3>
          <p className="text-[11px] text-slate-500">
            {t('cts_tier_note') ||
              'Tier 3 central repository synchronization (consulted only after Admin Priority Glossary and Verified HITL Cache).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCheckHealth}
            className="min-h-9 h-auto py-1.5 px-3 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-normal sm:whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
            <span>{t('cts_check_status_btn') || 'Check Status'}</span>
          </button>

          <button
            type="button"
            disabled={isSyncing}
            onClick={onSyncNow}
            className="min-h-9 h-auto py-1.5 px-3.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5 transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap"
          >
            <CloudCog className={`w-3.5 h-3.5 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? (t('cts_syncing_btn') || 'Syncing...') : (t('cts_sync_now_btn') || 'Sync Now')}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center gap-3 md:col-span-2">
          {ctsOnline ? (
            <>
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {t('cts_operating_normally') || 'CTS Service Operating Normally'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {t('cts_engine_online') || 'Central Translation Service online and synced with local dictionary rules.'}
                </p>
              </div>
            </>
          ) : (
            <>
              <XCircle className="w-6 h-6 text-rose-500 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {t('cts_offline_unreachable') || 'CTS Service Offline / Unreachable'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {t('cts_fallback_active') || 'Tier 1 Admin Glossary and Tier 2 HITL Cache remain active.'}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {t('cts_last_sync_label') || 'Last Repository Sync'}
          </p>
          <p className="text-xs font-bold text-slate-800 font-mono">
            {syncState.lastSync ? new Date(syncState.lastSync).toLocaleString() : 'Never'}
          </p>
          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
            {t('cts_version_label') || 'Version'}: {syncState.version ?? 0}
          </p>
        </div>
      </div>
    </div>
  );
}
