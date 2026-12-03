import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getPortalAuthHeaders } from '../../../../utils/superAdminAuthHeaders';

interface LicenseManagerProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
  subscriptionTier: string;
  setSubscriptionTier: (tier: string) => void;
  licenseKeyInput: string;
  setLicenseKeyInput: (key: string) => void;
  limitsActive: boolean;
  setLimitsActive: (active: boolean) => void;
  handleSubscriptionTierChange: (tier: string) => void;
  handleSaveFeatureEngineSettings: () => void | Promise<void>;
}

export function LicenseManager({
  db,
  onSaveDb,
  triggerStatus,
  subscriptionTier,
  licenseKeyInput,
  setLicenseKeyInput,
  setLimitsActive,
  setSubscriptionTier,
  handleSubscriptionTierChange,
  handleSaveFeatureEngineSettings
}: LicenseManagerProps) {
  const [isPushingUpgrade, setIsPushingUpgrade] = useState(false);
  const [pushConsoleLogs, setPushConsoleLogs] = useState<string[]>([]);

  const triggerCentralUpgrade = async () => {
    setIsPushingUpgrade(true);
    const resolvedLicenseKey = licenseKeyInput.trim() || db.config.licenseKey || '';
    const enterpriseLimits = {
      products: 10000,
      categories: 100,
      bankAccounts: 10,
      pickupLocations: 10,
      deliveryDistricts: 25,
      couriers: 6,
      adminUsers: 10,
      variantsPerProduct: 20,
      banners: 50
    };
    setPushConsoleLogs([
      '[CONNECTING] Dispatching authoritative Enterprise push upgrade to /api/v1/csrlmp/feature-engine...'
    ]);

    try {
      const res = await fetch('/api/v1/csrlmp/feature-engine', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          planType: 'custom',
          tier: 'ENTERPRISE_UNLIMITED',
          limitsActive: false,
          licenseKey: resolvedLicenseKey,
          featureLimits: enterpriseLimits,
          enableAiDescriptions: true,
          enableAutoTranslation: true,
          enableRiskProfiling: true,
          enableWhatsappSlip: true,
          enableBulkCourier: true,
          enableAuditCsv: true
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        const errMsg = data?.error || `Server rejected upgrade (${res.status})`;
        setPushConsoleLogs(prev => [...prev, `[ERROR] ${errMsg}`]);
        triggerStatus(errMsg, 'error');
        return;
      }

      handleSubscriptionTierChange('ENTERPRISE_UNLIMITED');
      setLimitsActive(false);
      if (resolvedLicenseKey) setLicenseKeyInput(resolvedLicenseKey);
      setSubscriptionTier('ENTERPRISE_UNLIMITED');

      const resolvedLimits = { ...enterpriseLimits, ...(data.limits || {}) };
      onSaveDb({
        ...db,
        config: {
          ...db.config,
          ...(data.config || {}),
          limitsActive: false,
          tier: 'ENTERPRISE_UNLIMITED' as any,
          licenseKey: resolvedLicenseKey,
          featureLimits: resolvedLimits,
          enableAiDescriptions: true,
          enableAutoTranslation: true,
          enableRiskProfiling: true,
          enableWhatsappSlip: true,
          enableBulkCourier: true,
          enableAuditCsv: true
        }
      });

      setPushConsoleLogs(prev => [
        ...prev,
        `[APPLIED] Plan upgraded to ${data.tier || 'ENTERPRISE_UNLIMITED'} (limitsActive=${String(data.limitsActive ?? false)})`,
        `[QUOTAS] Products=${resolvedLimits.products}, Variants=${resolvedLimits.variantsPerProduct}, Banners=${resolvedLimits.banners}, Admins=${resolvedLimits.adminUsers}`,
        '[SUCCESS] Authoritative Enterprise entitlements committed to database.'
      ]);
      triggerStatus('All system limits lifted! Upgraded to Enterprise Edition.', 'success');
    } catch (err: any) {
      const msg = err?.message || 'Network error executing push upgrade.';
      setPushConsoleLogs(prev => [...prev, `[ERROR] ${msg}`]);
      triggerStatus(msg, 'error');
    } finally {
      setIsPushingUpgrade(false);
    }
  };

  const revertToDemoLimits = async () => {
    setIsPushingUpgrade(true);
    const demoLimits = {
      products: 15,
      categories: 4,
      bankAccounts: 1,
      pickupLocations: 1,
      deliveryDistricts: 5,
      couriers: 1,
      adminUsers: 1,
      variantsPerProduct: 2,
      banners: 1
    };
    setPushConsoleLogs([
      '[CONNECTING] Reverting tenant entitlements to Free Trial / Demo baseline...'
    ]);

    try {
      const res = await fetch('/api/v1/csrlmp/feature-engine', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          planType: 'free_trial',
          tier: 'FREE',
          limitsActive: true,
          licenseKey: '',
          featureLimits: demoLimits,
          enableAiDescriptions: false,
          enableAutoTranslation: false,
          enableRiskProfiling: false,
          enableWhatsappSlip: false,
          enableBulkCourier: false,
          enableAuditCsv: false
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        const errMsg = data?.error || `Server rejected demo revert (${res.status})`;
        setPushConsoleLogs(prev => [...prev, `[ERROR] ${errMsg}`]);
        triggerStatus(errMsg, 'error');
        return;
      }

      handleSubscriptionTierChange('FREE');
      setLimitsActive(true);
      setLicenseKeyInput('');
      setSubscriptionTier('FREE');

      const resolvedLimits = { ...demoLimits, ...(data.limits || {}) };
      onSaveDb({
        ...db,
        config: {
          ...db.config,
          ...(data.config || {}),
          limitsActive: true,
          tier: (data.tier || 'FREE') as any,
          licenseKey: '',
          featureLimits: resolvedLimits,
          enableAiDescriptions: false,
          enableAutoTranslation: false,
          enableRiskProfiling: false,
          enableWhatsappSlip: false,
          enableBulkCourier: false,
          enableAuditCsv: false
        }
      });

      setPushConsoleLogs(prev => [
        ...prev,
        `[APPLIED] Plan reverted to ${data.tier || 'FREE'} (limitsActive=true)`,
        '[SUCCESS] Demo baseline limits enforced on server.'
      ]);
      triggerStatus('Reverted to standard Demo limits.', 'error');
    } catch (err: any) {
      const msg = err?.message || 'Failed to revert demo limits.';
      setPushConsoleLogs(prev => [...prev, `[ERROR] ${msg}`]);
      triggerStatus(msg, 'error');
    } finally {
      setIsPushingUpgrade(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6 text-left">
      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Settings className="w-4 h-4 text-indigo-600" /> Subscription Engine & License Customization
          </h4>
          <p className="text-xs text-slate-500">Enable premium capabilities, adjust active resource limits, and upgrade system license keys.</p>
        </div>
        <button
          type="button"
          onClick={handleSaveFeatureEngineSettings}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer shrink-0 shadow-3xs"
        >
          Save Engine Settings
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Enterprise License Key</label>
          <div className="flex">
            <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-400 text-xs">🔑</span>
            <input
              type="text"
              value={licenseKeyInput}
              onChange={(e) => setLicenseKeyInput(e.target.value)}
              placeholder="CO-ENT-XXXX-XXXX-XXXX"
              className="flex-1 min-w-0 block w-full bg-white border border-slate-200 rounded-r-xl px-3.5 py-2 text-xs font-semibold focus:ring-1 focus:ring-indigo-600 focus:outline-none font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Active Catalog Plan Tier</label>
          <select
            value={subscriptionTier}
            onChange={(e) => handleSubscriptionTierChange(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:ring-1 focus:ring-indigo-600 focus:outline-none text-slate-800"
          >
            <option value="T1">T1 - Free Version (Community / Starter Tier)</option>
            <option value="T2">T2 - Growth SME (Standard Tier)</option>
            <option value="T3">T3 - Enterprise Scale-Up (Unlimited Tier)</option>
            <option value="FREE">Free Tier (Community Edition)</option>
            <option value="STANDARD">Standard Business Plan</option>
            <option value="ENTERPRISE_UNLIMITED">Enterprise Grade (Unlimited)</option>
          </select>
        </div>
      </div>

      {/* Enterprise Engine Upgrader */}
      <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-left space-y-1">
          <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest block">EMERGENCY UPGRADE TUNNEL</span>
          <p className="text-xs font-extrabold text-slate-800">Lift All System Limits Remotely</p>
          <p className="text-[10px] text-slate-400 leading-normal">Pushes a centralized schema patch that safely deactivates the local restriction controller loop.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={revertToDemoLimits}
            className="flex-1 sm:flex-initial bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 font-bold text-[10px] px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            Revert Demo limits
          </button>
          <button
            type="button"
            onClick={triggerCentralUpgrade}
            disabled={isPushingUpgrade}
            className="flex-1 sm:flex-initial bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-4 py-2 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer shadow-3xs"
          >
            {isPushingUpgrade ? 'Connecting Server...' : '🚀 Execute Push Upgrade'}
          </button>
        </div>
      </div>

      {/* Simulated Upgrade Console Logs */}
      {pushConsoleLogs.length > 0 && (
        <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-[9px] text-indigo-300 space-y-1 text-left select-text max-h-48 overflow-y-auto leading-relaxed">
          {pushConsoleLogs.map((log, i) => (
            <div key={i} className={log.includes('[SUCCESS]') ? 'text-emerald-400 font-bold' : log.includes('[SUCCESS') ? 'text-emerald-400' : ''}>
              {log}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
