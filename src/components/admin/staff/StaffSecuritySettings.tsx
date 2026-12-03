import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, Clock, Smartphone, ShieldAlert, KeyRound } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { generateAuditLogId } from '../../../utils/idGenerator';
import { authFetchJson, formatAuthError } from '../../../utils/authFetch';

interface StaffSecuritySettingsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  t?: (key: string) => string;
}

const TIMEOUT_PRESETS = [1, 5, 10, 15, 30, 60, 120];

export const StaffSecuritySettings: React.FC<StaffSecuritySettingsProps> = ({
  db,
  onSaveDb,
  triggerStatus,
  t = (k: string) => k
}) => {
  const initialTimeout = (() => {
    const val = Number(db.config.securitySettings?.sessionTimeoutMinutes ?? 30);
    return Number.isFinite(val) && val >= 1 && val <= 120 ? Math.round(val) : 30;
  })();

  const [secTimeout, setSecTimeout] = useState<number>(initialTimeout);
  const [secRestrictConcurrent, setSecRestrictConcurrent] = useState<boolean>(db.config.securitySettings?.restrictConcurrentSessions ?? false);
  const [secMaxConcurrent, setSecMaxConcurrent] = useState<number>(db.config.securitySettings?.maxConcurrentSessions ?? 1);
  const [secIpBinding, setSecIpBinding] = useState<boolean>(db.config.securitySettings?.enforceIpBinding ?? false);
  const [secMinPassLen] = useState<number>(db.config.securitySettings?.minPasswordLength ?? 8);
  const [secMaxFailed, setSecMaxFailed] = useState<number>(db.config.securitySettings?.maxFailedLoginAttempts ?? 5);
  const [passwordExpiryDays, setPasswordExpiryDays] = useState<number>(90);
  const [saving, setSaving] = useState<boolean>(false);

  const isSuperAdmin = (() => {
    try {
      return JSON.parse(sessionStorage.getItem('currentUser') || '{}')?.role === 'SuperAdmin';
    } catch {
      return false;
    }
  })();

  useEffect(() => {
    let active = true;
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
    const authHeaders: Record<string, string> = {};
    if (token) authHeaders['Authorization'] = `Bearer ${token}`;

    authFetchJson('/api/v1/auth/security-policy', { headers: authHeaders, retryOnNetworkError: true })
      .then(({ ok, data }) => {
        if (!active || !ok || !data?.success || !data?.policy) return;
        const p = data.policy;
        const val = Number(p.sessionTimeoutMinutes);
        if (Number.isFinite(val) && val >= 1 && val <= 120) {
          setSecTimeout(Math.round(val));
        }
        if (typeof p.restrictConcurrentSessions === 'boolean') {
          setSecRestrictConcurrent(p.restrictConcurrentSessions);
        }
        if (Number.isFinite(Number(p.maxConcurrentSessions))) {
          setSecMaxConcurrent(Number(p.maxConcurrentSessions));
        }
        if (typeof p.enforceIpBinding === 'boolean') {
          setSecIpBinding(p.enforceIpBinding);
        }
        if (Number.isFinite(Number(p.maxFailedLoginAttempts))) {
          setSecMaxFailed(Number(p.maxFailedLoginAttempts));
        }
      })
      .catch(() => {});

    authFetchJson('/api/v1/auth/session-policy', { retryOnNetworkError: true })
      .then(({ ok, data }) => {
        if (!active) return;
        const val = Number(data?.timeoutMinutes);
        if (ok && data?.success && Number.isFinite(val) && val >= 1 && val <= 120) {
          setSecTimeout(Math.round(val));
        }
      })
      .catch(() => {});

    authFetchJson('/api/v1/auth/password-policy', { retryOnNetworkError: true })
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data?.success && typeof data.expiryDays === 'number') {
          setPasswordExpiryDays(data.expiryDays);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleSaveSecuritySettings = async () => {
    const rawNum = Number(secTimeout);
    if (!Number.isFinite(rawNum) || rawNum < 1 || rawNum > 120) {
      triggerStatus('Session inactivity timeout must be between 1 and 120 minutes.', 'error');
      return;
    }
    const boundedTimeout = Math.round(rawNum);
    setSaving(true);

    try {
      const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const policyRes = await authFetchJson('/api/v1/auth/security-policy', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionTimeoutMinutes: boundedTimeout,
          restrictConcurrentSessions: secRestrictConcurrent,
          maxConcurrentSessions: Number(secMaxConcurrent),
          enforceIpBinding: secIpBinding,
          maxFailedLoginAttempts: Number(secMaxFailed)
        })
      });

      if (!policyRes.ok || !policyRes.data?.success) {
        throw new Error(policyRes.errorMessage || policyRes.data?.error || 'Failed to update security policy.');
      }

      if (isSuperAdmin) {
        const pwdRes = await authFetchJson('/api/v1/auth/password-policy', {
          method: 'POST',
          headers,
          body: JSON.stringify({ expiryDays: passwordExpiryDays })
        });
        if (!pwdRes.ok || !pwdRes.data?.success) {
          throw new Error(pwdRes.errorMessage || pwdRes.data?.error || 'Failed to update password expiry policy.');
        }
      }

      const updatedDb = {
        ...db,
        config: {
          ...db.config,
          securitySettings: {
            sessionTimeoutMinutes: boundedTimeout,
            restrictConcurrentSessions: secRestrictConcurrent,
            maxConcurrentSessions: Number(secMaxConcurrent),
            enforceIpBinding: secIpBinding,
            minPasswordLength: Number(secMinPassLen),
            maxFailedLoginAttempts: Number(secMaxFailed)
          }
        }
      };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: isSuperAdmin ? 'Super Admin' : 'Merchant Admin',
        action: 'Security & Session Controls Updated',
        details: `Timeout: ${boundedTimeout}m | Concurrent Restrict: ${secRestrictConcurrent} (Max ${secMaxConcurrent}) | IP Binding: ${secIpBinding} | Password Expiry: ${passwordExpiryDays}d`,
        timestamp: new Date().toISOString()
      });
      onSaveDb(updatedDb);

      try {
        localStorage.setItem('session_timeout_minutes', String(boundedTimeout));
        sessionStorage.setItem('session_timeout_minutes', String(boundedTimeout));
        window.dispatchEvent(new CustomEvent('session-timeout-updated', { detail: { timeoutMinutes: boundedTimeout } }));
      } catch {}

      triggerStatus(t('stf_sec_saved_toast') || `Session timeout (${boundedTimeout}m) and security policies saved!`, 'success');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to save security policies.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 space-y-5 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              {t('staff_security_title') || 'Session Security & Multi-Device Access Control'}
            </h3>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {t('active_policy') || 'Active Policy'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {t('staff_security_desc') || 'Configure session inactivity timeouts across all user logins, prevent concurrent multi-device logins, and view password lifecycle rules.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveSecuritySettings}
          disabled={saving}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0 border-0"
        >
          <CheckCircle2 className="w-4 h-4" />
          {saving ? 'Saving...' : (t('save_security_policies') || 'Save Security Policies')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Session Inactivity Timeout */}
        <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-400">
            <Clock className="w-4 h-4" />
            <h4 className="text-xs font-bold">{t('stf_sec_timeout_title') || 'Session Inactivity Timeout'}</h4>
          </div>
          <p className="text-[11px] text-slate-400">
            {t('stf_sec_timeout_desc') || 'Automatically log out any inactive Admin, Super Admin, Staff, or Customer session.'}
          </p>
          <select
            value={TIMEOUT_PRESETS.includes(secTimeout) ? secTimeout : 'custom'}
            onChange={(e) => {
              const val = e.target.value;
              if (val !== 'custom') setSecTimeout(Number(val));
            }}
            className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-3 py-2 font-medium focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value={1}>1 Minute (Immediate Lockout)</option>
            <option value={5}>5 Minutes (Ultra Strict)</option>
            <option value={10}>10 Minutes (High Security)</option>
            <option value={15}>{t('stf_sec_15m') || '15 Minutes (Strict Security)'}</option>
            <option value={30}>{t('stf_sec_30m') || '30 Minutes (Recommended)'}</option>
            <option value={60}>{t('stf_sec_60m') || '60 Minutes (Standard Operations)'}</option>
            <option value={120}>{t('stf_sec_120m') || '120 Minutes (Extended Shift)'}</option>
            {!TIMEOUT_PRESETS.includes(secTimeout) && (
              <option value="custom">Custom ({secTimeout} Minutes)</option>
            )}
          </select>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="text-[10px] text-slate-400 font-semibold">Custom (1–120 min)</label>
            <input
              type="number"
              min={1}
              max={120}
              value={secTimeout}
              onChange={(e) => setSecTimeout(Number(e.target.value))}
              className="w-20 bg-slate-900 border border-slate-700 text-white text-xs rounded-md px-2 py-1 text-right font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Password Expiry Lifecycle Policy */}
        <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-2">
          <div className="flex items-center gap-2 text-emerald-400">
            <KeyRound className="w-4 h-4" />
            <h4 className="text-xs font-bold">{t('stf_sec_pwd_title') || 'Password Expiry Policy'}</h4>
          </div>
          <p className="text-[11px] text-slate-400">{t('stf_sec_pwd_desc') || 'Periodic password renewal across IAM accounts.'}</p>
          <select
            value={passwordExpiryDays}
            disabled={!isSuperAdmin}
            onChange={(e) => setPasswordExpiryDays(Number(e.target.value))}
            className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded-lg px-3 py-2 font-medium focus:outline-none focus:border-emerald-500 cursor-pointer disabled:opacity-60"
          >
            <option value={0}>{t('stf_sec_pwd_never') || 'Never (Exempt)'}</option>
            <option value={30}>{t('stf_sec_pwd_30d') || '30 Days (High Security)'}</option>
            <option value={90}>{t('stf_sec_pwd_90d') || '90 Days (Recommended Standard)'}</option>
          </select>
          <p className="text-[10px] text-slate-400">
            {isSuperAdmin
              ? (t('stf_sec_pwd_warn') || '7-day advance expiry warning displayed to users.')
              : 'Managed platform-wide by Super Admin.'}
          </p>
        </div>

        {/* Concurrent Session Restriction */}
        <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-2">
          <div className="flex items-center gap-2 text-sky-400">
            <Smartphone className="w-4 h-4" />
            <h4 className="text-xs font-bold">{t('stf_sec_device_title') || 'Single User Device Lock'}</h4>
          </div>
          <p className="text-[11px] text-slate-400">{t('stf_sec_device_desc') || 'Restrict single staff user account from logging in simultaneously on multiple devices.'}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-slate-300 font-medium">{t('stf_sec_prevent_concurrent') || 'Prevent Concurrent Logins'}</span>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={secRestrictConcurrent}
                onChange={(e) => setSecRestrictConcurrent(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
          {secRestrictConcurrent && (
            <div className="pt-2 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">{t('stf_sec_max_device') || 'Max Device Limit'}</span>
              <select
                value={secMaxConcurrent}
                onChange={(e) => setSecMaxConcurrent(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 text-white text-xs rounded-md px-2 py-1 cursor-pointer"
              >
                <option value={1}>{t('stf_sec_1_session') || '1 Active Session'}</option>
                <option value={2}>{t('stf_sec_2_devices') || '2 Max Devices'}</option>
                <option value={3}>{t('stf_sec_3_devices') || '3 Max Devices'}</option>
              </select>
            </div>
          )}
        </div>

        {/* IP Network Binding & Lockout */}
        <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700/80 space-y-2">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldAlert className="w-4 h-4" />
            <h4 className="text-xs font-bold">{t('stf_sec_net_title') || 'Network & Lockout Policy'}</h4>
          </div>
          <p className="text-[11px] text-slate-400">{t('stf_sec_net_desc') || 'Bind active session tokens strictly to client IP addresses and enforce attempt limits.'}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-slate-300 font-medium">{t('stf_sec_enforce_ip') || 'Enforce IP Network Binding'}</span>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={secIpBinding}
                onChange={(e) => setSecIpBinding(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
          <div className="pt-2 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">{t('stf_sec_failed_lockout') || 'Failed Login Lockout'}</span>
            <select
              value={secMaxFailed}
              onChange={(e) => setSecMaxFailed(Number(e.target.value))}
              className="bg-slate-900 border border-slate-700 text-white text-xs rounded-md px-2 py-1 cursor-pointer"
            >
              <option value={3}>{t('stf_sec_3_attempts') || '3 Failed Attempts'}</option>
              <option value={5}>{t('stf_sec_5_attempts') || '5 Failed Attempts'}</option>
              <option value={10}>{t('stf_sec_10_attempts') || '10 Failed Attempts'}</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
