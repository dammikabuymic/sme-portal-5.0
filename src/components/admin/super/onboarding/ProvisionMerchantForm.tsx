import React from 'react';
import { UserPlus, Loader2, Eye, EyeOff } from 'lucide-react';

const PLANS: Array<{ id: string; label: string }> = [
  { id: 'free_trial', label: 'Free Trial' },
  { id: 'basic', label: 'Basic' },
  { id: 'pro', label: 'Pro' },
  { id: 'custom', label: 'Custom Enterprise' }
];

interface ProvisionMerchantFormProps {
  storeName: string;
  setStoreName: (val: string) => void;
  domain: string;
  setDomain: (val: string) => void;
  planType: string;
  setPlanType: (val: string) => void;
  adminEmail: string;
  setAdminEmail: (val: string) => void;
  adminName: string;
  setAdminName: (val: string) => void;
  adminPassword: string;
  setAdminPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  provisioning: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const ProvisionMerchantForm: React.FC<ProvisionMerchantFormProps> = ({
  storeName,
  setStoreName,
  domain,
  setDomain,
  planType,
  setPlanType,
  adminEmail,
  setAdminEmail,
  adminName,
  setAdminName,
  adminPassword,
  setAdminPassword,
  showPassword,
  setShowPassword,
  provisioning,
  onSubmit
}) => (
  <form onSubmit={onSubmit} className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4">
    <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
      <div className="p-2.5 bg-slate-900 text-white rounded-xl">
        <UserPlus className="w-4 h-4" />
      </div>
      <div>
        <h4 className="text-sm font-bold text-slate-900">Provision New Merchant &amp; Predefine Admin Username</h4>
        <p className="text-xs text-slate-500">
          Creates the isolated tenant, assigns the predefined MerchantAdmin username &amp; temporary password, and generates the onboarding URL.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name *</label>
        <input
          type="text"
          required
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          placeholder="Ceylon Spice Collective"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Custom Domain (Optional)</label>
        <input
          type="text"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="spices.example.lk"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Commercial Plan</label>
        <select
          value={planType}
          onChange={(e) => setPlanType(e.target.value)}
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
        >
          {PLANS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Predefined Admin Username (Email) *</label>
        <input
          type="email"
          required
          value={adminEmail}
          onChange={(e) => setAdminEmail(e.target.value)}
          placeholder="owner@vendor.lk"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Display Name</label>
        <input
          type="text"
          value={adminName}
          onChange={(e) => setAdminName(e.target.value)}
          placeholder="Store Owner"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Temporary Password (min 8 chars) *</label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            placeholder="TempPass!2026"
            className="w-full pl-3 pr-9 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900"
          />
          <button
            type="button"
            aria-label={showPassword ? 'Hide initial password' : 'Show initial password'}
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer bg-transparent border-0 p-0.5"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>

    <div className="flex justify-end">
      <button
        type="submit"
        disabled={provisioning}
        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {provisioning ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
        <span>{provisioning ? 'Provisioning...' : 'Provision & Generate Onboarding URL'}</span>
      </button>
    </div>
  </form>
);
