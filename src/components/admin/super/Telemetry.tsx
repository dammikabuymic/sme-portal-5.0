import React, { useState, useCallback, useEffect } from 'react';
import { ShieldAlert, RefreshCw, Activity, Users, Lock, Zap } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { getPortalAuthHeaders } from '../../../utils/superAdminAuthHeaders';

interface TelemetryProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

export default function Telemetry({ db, triggerStatus }: TelemetryProps) {
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<any>(null);

  const loadTelemetry = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/v1/central/telemetry', {
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        cache: 'no-store'
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.success && json?.telemetry) {
        setTelemetry(json.telemetry);
      }
    } catch {
      // Keep previous telemetry snapshot on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTelemetry();
  }, [loadTelemetry]);

  const executeTelemetryAction = async (
    action: 'integrity_scan' | 'toggle_strict_port' | 'clear_edge_cache',
    pendingMsg: string
  ) => {
    try {
      setActionBusy(action);
      triggerStatus(pendingMsg, 'sync');
      const res = await fetch('/api/v1/central/telemetry/action', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ action })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        triggerStatus(json?.error || `Telemetry action '${action}' failed (HTTP ${res.status}).`, 'error');
        return;
      }
      triggerStatus(json.message || 'Telemetry action completed.', 'success');
      await loadTelemetry();
    } catch (err: any) {
      triggerStatus(err?.message || 'Failed to execute telemetry action.', 'error');
    } finally {
      setActionBusy(null);
    }
  };

  const recentEvents = Array.isArray(telemetry?.recentEvents) ? telemetry.recentEvents : [];
  const strictPortActive = telemetry ? Boolean(telemetry.strictPortEnforcement) : true;
  const lastScanDisplay = telemetry?.lastIntegrityScanAt
    ? new Date(telemetry.lastIntegrityScanAt).toLocaleString()
    : 'Pending scan';

  return (
    <div className="space-y-6">
      {/* Top Runtime Overview Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-5 text-left flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Runtime Mode & Memory</span>
            <h4 className="text-xl font-black text-indigo-600">
              {telemetry ? `${telemetry.memoryUsageMb} MB` : '—'}
            </h4>
            <p className="text-[10px] text-emerald-600 font-bold">
              {telemetry?.databaseMode || 'Syncing telemetry...'}
            </p>
          </div>
          <div className="w-11 h-11 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 border border-indigo-100 shrink-0">
            <Zap className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-5 text-left flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Sessions / Revoked</span>
            <h4 className="text-xl font-black text-slate-800">
              {telemetry ? `${telemetry.activeSessionsCount} / ${telemetry.revokedTokensCount}` : '—'}
            </h4>
            <p className="text-[10px] text-slate-500 font-semibold">
              Timeout: {telemetry?.securityPolicy?.sessionTimeoutMinutes ?? 30}m policy
            </p>
          </div>
          <div className="w-11 h-11 bg-slate-100 rounded-full flex items-center justify-center text-slate-700 shrink-0">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-5 text-left flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">IAM Accounts / Locked</span>
            <h4 className="text-xl font-black text-slate-800">
              {telemetry ? `${telemetry.totalUsersCount} / ${telemetry.lockedAccountsCount}` : '—'}
            </h4>
            <p className="text-[10px] text-slate-500 font-semibold">
              Lockout threshold: {telemetry?.securityPolicy?.maxFailedLoginAttempts ?? 5} tries
            </p>
          </div>
          <div className="w-11 h-11 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 border border-emerald-100 shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-5 text-left flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Worker Uptime / Logs</span>
            <h4 className="text-xl font-black text-slate-800">
              {telemetry ? `${telemetry.uptimeSeconds}s` : '—'}
            </h4>
            <p className="text-[10px] text-indigo-600 font-bold">
              {telemetry?.auditLogsCount ?? db.auditLogs?.length ?? 0} Audit Entries
            </p>
          </div>
          <div className="w-11 h-11 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 border border-blue-100 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols wide): Live Security & Audit Events */}
        <div className="lg:col-span-2 space-y-6 text-left">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-indigo-600" /> Live Security & System Audit Feed
                </h4>
                <p className="text-xs text-slate-500">Authoritative platform events, security policy updates, and edge telemetry actions.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={loadTelemetry}
                  disabled={loading}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1 border border-slate-200"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  disabled={actionBusy !== null}
                  onClick={() => executeTelemetryAction('integrity_scan', 'Running cryptographic integrity scan across store partitions...')}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl transition cursor-pointer shrink-0 border-0"
                >
                  {actionBusy === 'integrity_scan' ? 'Scanning...' : 'Run Integrity Scan'}
                </button>
              </div>
            </div>

            {/* Mobile Stacked Card List */}
            <div className="md:hidden space-y-2.5">
              {recentEvents.length === 0 ? (
                <div className="py-6 text-center text-slate-400 font-medium text-xs">
                  {loading ? 'Loading live telemetry events...' : 'No telemetry or audit events recorded yet.'}
                </div>
              ) : (
                recentEvents.map((ev: any) => (
                  <div key={ev.id} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {ev.action}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold font-mono">
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] font-bold text-slate-800 break-words">{ev.user}</p>
                    <p className="text-slate-600 leading-normal font-medium break-words">{ev.details}</p>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[600px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="pb-2">Actor</th>
                    <th className="pb-2">Event Action</th>
                    <th className="pb-2">Details</th>
                    <th className="pb-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold">
                  {recentEvents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400 font-medium">
                        {loading ? 'Loading live telemetry events...' : 'No telemetry or audit events recorded yet.'}
                      </td>
                    </tr>
                  ) : (
                    recentEvents.map((ev: any) => (
                      <tr key={ev.id} className="hover:bg-slate-50 transition">
                        <td className="py-3 pr-3 font-mono text-[11px] font-bold text-slate-800 whitespace-nowrap break-words">
                          {ev.user}
                        </td>
                        <td className="py-3 pr-3">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 border border-indigo-100 whitespace-nowrap">
                            {ev.action}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-slate-600 max-w-xs leading-normal font-medium break-words">
                          {ev.details}
                        </td>
                        <td className="py-3 text-right text-[10px] text-slate-400 font-semibold whitespace-nowrap">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Server Health & Hardening controls */}
        <div className="space-y-6 text-left">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              Security Hardening Actions
            </h4>
            <p className="text-xs text-slate-500 font-medium">Toggle transport hardening protocols or flush tenant entitlement and onboarding worker caches.</p>

            <div className="space-y-3 pt-2 font-bold">
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => executeTelemetryAction('toggle_strict_port', 'Updating strict HTTPS transport enforcement...')}
                className="w-full bg-slate-100 hover:bg-slate-200 disabled:opacity-50 border border-slate-200 text-slate-800 font-bold text-xs py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                {actionBusy === 'toggle_strict_port'
                  ? 'Updating Enforcement...'
                  : `Strict Port 443: ${strictPortActive ? 'ENABLED' : 'DISABLED'}`}
              </button>

              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => executeTelemetryAction('clear_edge_cache', 'Flushing tenant entitlement & onboarding caches...')}
                className="w-full bg-slate-100 hover:bg-slate-200 disabled:opacity-50 border border-slate-200 text-slate-800 font-bold text-xs py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                {actionBusy === 'clear_edge_cache' ? 'Flushing Caches...' : 'Clear Edge Worker Cache'}
              </button>
            </div>
          </div>

          <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 border border-slate-800 shadow-md space-y-3">
            <h5 className="text-xs font-black uppercase text-indigo-400 tracking-wider">
              Integrity Statistics
            </h5>
            <ul className="text-xs space-y-2 text-slate-300 font-semibold">
              <li className="flex flex-wrap justify-between gap-2 border-b border-slate-800 pb-1.5">
                <span>IP Session Binding:</span>
                <span className="text-emerald-400 font-mono font-bold">
                  {telemetry?.securityPolicy?.enforceIpBinding ? 'Enforced' : 'Optional'}
                </span>
              </li>
              <li className="flex flex-wrap justify-between gap-2 border-b border-slate-800 pb-1.5">
                <span>Concurrent Lock:</span>
                <span className="text-emerald-400 font-bold">
                  {telemetry?.securityPolicy?.restrictConcurrentSessions
                    ? `Max ${telemetry?.securityPolicy?.maxConcurrentSessions}`
                    : 'Disabled'}
                </span>
              </li>
              <li className="flex flex-wrap justify-between border-b border-slate-800 pb-1.5 gap-2">
                <span>Last Integrity Scan:</span>
                <span className="text-emerald-400 font-bold text-right">{lastScanDisplay}</span>
              </li>
              <li className="flex flex-wrap justify-between gap-2">
                <span>Last Cache Flush:</span>
                <span className="text-slate-400 font-mono text-right">
                  {telemetry?.edgeCacheClearedAt ? new Date(telemetry.edgeCacheClearedAt).toLocaleTimeString() : 'Never'}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
