import React from 'react';
import { Loader2 } from 'lucide-react';

export const VENDOR_PLANS: Array<{ id: string; label: string }> = [
  { id: 'free_trial', label: 'Free Trial' },
  { id: 'basic', label: 'Basic' },
  { id: 'pro', label: 'Pro' },
  { id: 'custom', label: 'Custom Enterprise' }
];

export const VENDOR_LIFECYCLES = ['PROVISIONED', 'ONBOARDING', 'ACTIVE', 'SUSPENDED', 'ARCHIVED'];

interface CentralProvisionVendorFormProps {
  storeName: string;
  setStoreName: (v: string) => void;
  domain: string;
  setDomain: (v: string) => void;
  planType: string;
  setPlanType: (v: string) => void;
  adminEmail: string;
  setAdminEmail: (v: string) => void;
  adminName: string;
  setAdminName: (v: string) => void;
  adminPassword: string;
  setAdminPassword: (v: string) => void;
  provisioning: boolean;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const CentralProvisionVendorForm: React.FC<CentralProvisionVendorFormProps> = ({
  storeName, setStoreName,
  domain, setDomain,
  planType, setPlanType,
  adminEmail, setAdminEmail,
  adminName, setAdminName,
  adminPassword, setAdminPassword,
  provisioning,
  onCancel,
  onSubmit
}) => (
  <form onSubmit={onSubmit} className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4">
    <h4 className="text-sm font-bold text-slate-900">Provision New Vendor Tenant &amp; Administrator</h4>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name *</label>
        <input
          type="text"
          required
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          placeholder="Ceylon Spice Collective"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Custom Domain</label>
        <input
          type="text"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="spices.example.lk"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Commercial Plan</label>
        <select
          value={planType}
          onChange={(e) => setPlanType(e.target.value)}
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
        >
          {VENDOR_PLANS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">MerchantAdmin Email *</label>
        <input
          type="email"
          required
          value={adminEmail}
          onChange={(e) => setAdminEmail(e.target.value)}
          placeholder="owner@vendor.lk"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Administrator Name</label>
        <input
          type="text"
          value={adminName}
          onChange={(e) => setAdminName(e.target.value)}
          placeholder="Store Owner"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Password (min 8 chars) *</label>
        <input
          type="password"
          required
          minLength={8}
          value={adminPassword}
          onChange={(e) => setAdminPassword(e.target.value)}
          placeholder="Temporary password"
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900"
        />
      </div>
    </div>
    <div className="flex justify-end gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={provisioning}
        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
      >
        {provisioning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>Provision Atomically</span>
      </button>
    </div>
  </form>
);
