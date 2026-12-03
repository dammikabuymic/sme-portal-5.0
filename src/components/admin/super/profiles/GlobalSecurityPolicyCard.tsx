import React from 'react';
import { Clock, CheckCircle2, Copy, Check, X } from 'lucide-react';
import { AdminUser } from './adminProfileTypes';

const TIMEOUT_PRESETS = [1, 5, 10, 15, 30, 60, 120];

interface GlobalSecurityPolicyCardProps {
  sessionTimeoutMinutes: number;
  setSessionTimeoutMinutes: (val: number) => void;
  passwordExpiryDays: number;
  setPasswordExpiryDays: (val: number) => void;
  savingPolicy: boolean;
  onSaveGlobalPolicies: () => void;
}

export const GlobalSecurityPolicyCard: React.FC<GlobalSecurityPolicyCardProps> = ({
  sessionTimeoutMinutes,
  setSessionTimeoutMinutes,
  passwordExpiryDays,
  setPasswordExpiryDays,
  savingPolicy,
  onSaveGlobalPolicies
}) => (
  <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-5 space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4 text-amber-600" />
        <div>
          <h4 className="text-sm font-bold text-slate-900">Session Inactivity Timeout &amp; Password Lifecycle Policy</h4>
          <p className="text-xs text-slate-500">Applies globally to Super Admin, Merchant Admin, Staff, and Customer logins.</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onSaveGlobalPolicies}
        disabled={savingPolicy}
        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 shrink-0"
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        {savingPolicy ? 'Saving Policy...' : 'Save Session & Password Policy'}
      </button>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
        <label className="block text-xs font-bold text-slate-800">Idle Session Timeout (Minutes)</label>
        <div className="flex items-center gap-2">
          <select
            value={TIMEOUT_PRESETS.includes(sessionTimeoutMinutes) ? sessionTimeoutMinutes : 'custom'}
            onChange={(e) => {
              const val = e.target.value;
              if (val !== 'custom') setSessionTimeoutMinutes(Number(val));
            }}
            className="flex-1 bg-white border border-slate-200 text-slate-900 text-xs rounded-lg px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value={1}>1 Minute (Immediate Lockout)</option>
            <option value={5}>5 Minutes (Ultra Strict)</option>
            <option value={10}>10 Minutes (High Security)</option>
            <option value={15}>15 Minutes (Strict Security)</option>
            <option value={30}>30 Minutes (Recommended)</option>
            <option value={60}>60 Minutes (Standard Operations)</option>
            <option value={120}>120 Minutes (Extended Shift)</option>
            {!TIMEOUT_PRESETS.includes(sessionTimeoutMinutes) && (
              <option value="custom">Custom ({sessionTimeoutMinutes} Minutes)</option>
            )}
          </select>
          <input
            type="number"
            min={1}
            max={120}
            value={sessionTimeoutMinutes}
            onChange={(e) => setSessionTimeoutMinutes(Number(e.target.value))}
            aria-label="Custom idle timeout minutes"
            className="w-24 bg-white border border-slate-200 text-slate-900 text-xs rounded-lg px-3 py-2 font-mono font-bold text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <p className="text-[11px] text-slate-500">Valid range: 1 to 120 minutes across all active user roles.</p>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
        <label className="block text-xs font-bold text-slate-800">IAM Password Expiry Cycle</label>
        <select
          value={passwordExpiryDays}
          onChange={(e) => setPasswordExpiryDays(Number(e.target.value))}
          className="w-full bg-white border border-slate-200 text-slate-900 text-xs rounded-lg px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value={0}>Never (Exempt)</option>
          <option value={30}>30 Days (High Security)</option>
          <option value={90}>90 Days (Recommended Standard)</option>
        </select>
        <p className="text-[11px] text-slate-500">7-day advance warning shown prior to credential expiration.</p>
      </div>
    </div>
  </div>
);

interface ProvisionedCredentialBannerProps {
  provisionedCred: { name: string; email: string; password: string };
  copiedProvisioned: boolean;
  onCopy: () => void;
  onDismiss: () => void;
}

export const ProvisionedCredentialBanner: React.FC<ProvisionedCredentialBannerProps> = ({
  provisionedCred,
  copiedProvisioned,
  onCopy,
  onDismiss
}) => (
  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="space-y-1">
      <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        Temporary Login Credentials for {provisionedCred.name} ({provisionedCred.email})
      </p>
      <p className="text-[11px] text-emerald-800">
        One-time display only. The administrator will be required to change this password on first login.
      </p>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <code className="px-3 py-1.5 bg-white border border-emerald-300 rounded-lg font-mono text-xs font-bold text-slate-900">
        {provisionedCred.password}
      </code>
      <button
        type="button"
        onClick={onCopy}
        className="px-3 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 flex items-center gap-1 cursor-pointer"
      >
        {copiedProvisioned ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        {copiedProvisioned ? 'Copied' : 'Copy'}
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss credentials banner"
        className="p-1.5 text-emerald-700 hover:text-emerald-900 bg-transparent border-0 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  </div>
);

interface DeleteAdminConfirmBannerProps {
  user: AdminUser;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteAdminConfirmBanner: React.FC<DeleteAdminConfirmBannerProps> = ({
  user,
  onCancel,
  onConfirm
}) => (
  <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <p className="text-xs font-bold text-rose-900">
      Permanently remove Store Admin "{user.name}" ({user.email})?
    </p>
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onCancel}
        className="px-3 py-1.5 bg-white border border-rose-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onConfirm}
        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg border-0 cursor-pointer"
      >
        Confirm Removal
      </button>
    </div>
  </div>
);
