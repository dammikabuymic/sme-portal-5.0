import React from 'react';
import { 
  Clock, 
  Calendar, 
  Package, 
  RefreshCw, 
  Save, 
  Sparkles, 
  Truck, 
  CheckCircle2, 
  Lock,
  SlidersHorizontal,
  ShieldAlert
} from 'lucide-react';
import { TenantContext, TenantFeatures } from '../../../../server/middleware/tenantGuard';
import { AdminViewMode } from '../../../../types/configSubtypes';
import {
  ADMIN_VIEW_MODES,
  ADMIN_VIEW_MODE_DESCRIPTORS,
  getDefaultAdminViewModeForPlan,
  getPackageCeilingViewMode,
  resolvePackagePlanKey
} from '../../../../utils/adminViewMode';

interface TenantEntitlementsTabProps {
  activeTenant: TenantContext | null;
  setActiveTenant: React.Dispatch<React.SetStateAction<TenantContext | null>>;
  daysRemaining: number;
  saving: boolean;
  onAdd30DaysTrial: () => void;
  onSaveEntitlements: () => void;
  onFeatureToggle: (key: keyof TenantFeatures) => void;
  onCourierToggle: (courierId: string) => void;
}

export const TenantEntitlementsTab: React.FC<TenantEntitlementsTabProps> = ({
  activeTenant,
  setActiveTenant,
  daysRemaining,
  saving,
  onAdd30DaysTrial,
  onSaveEntitlements,
  onFeatureToggle,
  onCourierToggle
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column: Plan & Trial Management */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 font-bold text-gray-800 text-sm border-b pb-3">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>Subscription & Trial Status</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Plan Type</label>
              <select
                value={activeTenant?.planType || 'free_trial'}
                onChange={(e) => {
                  if (!activeTenant) return;
                  const nextPlan = e.target.value as TenantContext['planType'];
                  const pkg = resolvePackagePlanKey(nextPlan);
                  const nextCeiling = getPackageCeilingViewMode(pkg);
                  const nextDefaultMode = getDefaultAdminViewModeForPlan(pkg);
                  const nextCommitment = pkg !== 'free_trial';
                  setActiveTenant({
                    ...activeTenant,
                    planType: nextPlan,
                    adminViewMode: nextDefaultMode,
                    maxAdminViewMode: nextCeiling,
                    adminViewLocked: false,
                    commitmentExtended: nextCommitment,
                    features: {
                      ...activeTenant.features,
                      adminViewMode: nextDefaultMode,
                      maxAdminViewMode: nextCeiling,
                      adminViewLocked: false,
                      commitmentExtended: nextCommitment
                    }
                  });
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="free_trial">30-Day Free Trial</option>
                <option value="basic">Basic SME Plan</option>
                <option value="pro">Pro Merchant Tier</option>
                <option value="custom">Custom Enterprise</option>
              </select>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium">Trial Expiry:</span>
                <span className="font-bold text-emerald-700">
                  {activeTenant ? new Date(activeTenant.trialEndsAt).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium">Days Remaining:</span>
                <span className="font-black text-slate-800 text-sm">
                  {daysRemaining} Days
                </span>
              </div>

              <button
                type="button"
                onClick={onAdd30DaysTrial}
                className="w-full mt-2 py-1.5 px-3 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                <span>Extend Trial (+30 Days)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quota Limits Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 font-bold text-gray-800 text-sm border-b pb-3">
            <Package className="w-4 h-4 text-emerald-600" />
            <span>Catalog & Courier Quotas</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-gray-600">Max Active SKU Limit:</span>
                <span className="text-emerald-700 font-bold">{activeTenant?.maxProducts || 50} SKUs</span>
              </div>
              <input
                type="range"
                min="10"
                max="1000"
                step="10"
                value={activeTenant?.maxProducts || 50}
                onChange={(e) => activeTenant && setActiveTenant({ ...activeTenant, maxProducts: parseInt(e.target.value) })}
                className="w-full accent-emerald-600"
              />
              <p className="text-[10px] text-gray-400 mt-1">Free Trial hard default: 50 SKUs</p>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-gray-600">Max Active Couriers:</span>
                <span className="text-emerald-700 font-bold">{activeTenant?.maxCouriers || 1} Courier</span>
              </div>
              <input
                type="number"
                min="1"
                max="5"
                value={activeTenant?.maxCouriers || 1}
                onChange={(e) => activeTenant && setActiveTenant({ ...activeTenant, maxCouriers: parseInt(e.target.value) || 1 })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold"
              />
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-gray-600">Max Active Promotional Banners:</span>
                <span className="text-emerald-700 font-bold">{activeTenant?.maxBanners || 1} Banner(s)</span>
              </div>
              <input
                type="number"
                min="1"
                max="100"
                value={activeTenant?.maxBanners || 1}
                onChange={(e) => activeTenant && setActiveTenant({ ...activeTenant, maxBanners: Math.max(1, parseInt(e.target.value) || 1) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {[
                  { label: 'Free (1)', count: 1 },
                  { label: 'Basic (3)', count: 3 },
                  { label: 'Pro (10)', count: 10 },
                  { label: 'Enterprise (50)', count: 50 },
                ].map(preset => (
                  <button
                    key={preset.count}
                    type="button"
                    onClick={() => activeTenant && setActiveTenant({ ...activeTenant, maxBanners: preset.count })}
                    className="flex-1 min-w-[70px] py-1 px-2 text-[10px] font-bold rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 transition cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-gray-400 mt-1">Free Trial hard default: 1 active promotional banner</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSaveEntitlements}
            disabled={saving}
            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saving ? 'Saving...' : 'Save Quotas & View Policy'}</span>
          </button>
        </div>
      </div>

      {/* Middle & Right Column: Workspace View Governance, Feature Flags & Courier Whitelist */}
      <div className="lg:col-span-2 space-y-6">
        {/* Workspace Function View & Trial Expiry Governance */}
        {activeTenant && (() => {
          const pkg = resolvePackagePlanKey(activeTenant.planType);
          const packageCeiling = getPackageCeilingViewMode(pkg);
          const activeMode: AdminViewMode = activeTenant.adminViewMode || activeTenant.features?.adminViewMode || getDefaultAdminViewModeForPlan(pkg);
          const maxAllowedMode: AdminViewMode = activeTenant.maxAdminViewMode || activeTenant.features?.maxAdminViewMode || packageCeiling;
          const isLocked = Boolean(activeTenant.adminViewLocked ?? activeTenant.features?.adminViewLocked);
          const isCommitmentExtended = Boolean(activeTenant.commitmentExtended ?? activeTenant.features?.commitmentExtended ?? (pkg !== 'free_trial'));
          const isTrialExpired = pkg === 'free_trial' && daysRemaining <= 0 && !isCommitmentExtended;

          const updateWorkspaceField = (patch: {
            adminViewMode?: AdminViewMode;
            maxAdminViewMode?: AdminViewMode;
            adminViewLocked?: boolean;
            commitmentExtended?: boolean;
          }) => {
            setActiveTenant({
              ...activeTenant,
              ...patch,
              features: {
                ...activeTenant.features,
                ...patch
              }
            });
          };

          return (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
                  <span>Workspace Function View &amp; Commitment Control</span>
                </div>
                <span className={`text-[11px] font-semibold tabular-nums ${
                  isTrialExpired ? 'text-rose-700' : isLocked ? 'text-amber-700' : 'text-slate-600'
                }`}>
                  {isTrialExpired
                    ? 'Free Trial Expired — Restricted to Basic'
                    : isLocked
                      ? `Locked at ${ADMIN_VIEW_MODE_DESCRIPTORS[activeMode].shortLabel}`
                      : `Active: ${ADMIN_VIEW_MODE_DESCRIPTORS[activeMode].shortLabel}`}
                </span>
              </div>

              {isTrialExpired && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2 text-rose-900">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">Free trial ended without extended commitment</div>
                      <p className="text-[11px] text-rose-700">
                        Restrict workspace switching to Basic Function View, extend trial days, or mark commitment extended.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateWorkspaceField({
                      adminViewMode: 'basic',
                      maxAdminViewMode: 'basic',
                      adminViewLocked: true,
                      commitmentExtended: false
                    })}
                    className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Enforce Basic &amp; Lock
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Active Function View Mode
                  </label>
                  <select
                    aria-label="Active Function View Mode"
                    value={activeMode}
                    onChange={(e) => updateWorkspaceField({ adminViewMode: e.target.value as AdminViewMode })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {ADMIN_VIEW_MODES.map((m) => (
                      <option key={m} value={m}>
                        {ADMIN_VIEW_MODE_DESCRIPTORS[m].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Max Permitted View Ceiling
                  </label>
                  <select
                    aria-label="Max Permitted View Ceiling"
                    value={maxAllowedMode}
                    onChange={(e) => updateWorkspaceField({ maxAdminViewMode: e.target.value as AdminViewMode })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {ADMIN_VIEW_MODES.map((m) => (
                      <option key={m} value={m}>
                        Up to {ADMIN_VIEW_MODE_DESCRIPTORS[m].shortLabel} View
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLocked}
                    onChange={(e) => updateWorkspaceField({ adminViewLocked: e.target.checked })}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div>
                    <div className="font-semibold text-slate-800">Lock Merchant View Switching</div>
                    <p className="text-[11px] text-slate-500">
                      Prevents merchant admin from changing workspace complexity level.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCommitmentExtended}
                    onChange={(e) => updateWorkspaceField({ commitmentExtended: e.target.checked })}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div>
                    <div className="font-semibold text-slate-800">Commitment Extended</div>
                    <p className="text-[11px] text-slate-500">
                      Confirms vendor commitment so trial expiry does not lock workspace to Basic.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          );
        })()}

        {/* Optional Upgradable Feature Flags */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div className="flex items-center gap-2 font-bold text-gray-800 text-sm">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Upgradable Feature Entitlements</span>
            </div>
            <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-semibold whitespace-nowrap">
              8 Capabilities
            </span>
          </div>

          {activeTenant && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <FeatureToggleCard
                title="Online Payment Gateways (IPGs)"
                subtitle="PayHere, WEBXPAY, Genie"
                isUnlocked={activeTenant.features.onlineIpga}
                onToggle={() => onFeatureToggle('onlineIpga')}
              />
              <FeatureToggleCard
                title="Express 1-Click WhatsApp"
                subtitle="Direct WhatsApp checkout drawer"
                isUnlocked={activeTenant.features.whatsappCheckout}
                onToggle={() => onFeatureToggle('whatsappCheckout')}
              />
              <FeatureToggleCard
                title="COD Phone SMS OTP"
                subtitle="Fraud prevention phone verification"
                isUnlocked={activeTenant.features.codSmsOtp}
                onToggle={() => onFeatureToggle('codSmsOtp')}
              />
              <FeatureToggleCard
                title="Service Booking Calendar"
                subtitle="Time-slot appointment reservation"
                isUnlocked={activeTenant.features.serviceBooking}
                onToggle={() => onFeatureToggle('serviceBooking')}
              />
              <FeatureToggleCard
                title="BNPL Installment Widgets"
                subtitle="Koko & Mintpay price calculator"
                isUnlocked={activeTenant.features.bnplWidgets}
                onToggle={() => onFeatureToggle('bnplWidgets')}
              />
              <FeatureToggleCard
                title="B2B Quotation Builder"
                subtitle="Custom RFQ form with uploads"
                isUnlocked={activeTenant.features.b2bQuotes}
                onToggle={() => onFeatureToggle('b2bQuotes')}
              />
              <FeatureToggleCard
                title="Courier COD Remittance"
                subtitle="Cash held vs bank settlement matrix"
                isUnlocked={activeTenant.features.codRemittance}
                onToggle={() => onFeatureToggle('codRemittance')}
              />
              <FeatureToggleCard
                title="Custom SMS Telco Adapters"
                subtitle="Dialog BizCRM / Mobitel Enterprise"
                isUnlocked={activeTenant.features.customSmsGateway}
                onToggle={() => onFeatureToggle('customSmsGateway')}
              />
            </div>
          )}
        </div>

        {/* Permitted Courier Dispatch Adapters */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div className="flex items-center gap-2 font-bold text-gray-800 text-sm">
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>Permitted Courier Adapters Whitelist</span>
            </div>
            <span className="text-[11px] text-gray-500 font-medium">
              {activeTenant?.allowedCouriers.length || 0} of 5 Active
            </span>
          </div>

          {activeTenant && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              {['koombiyo', 'domex', 'pronto', 'fulfilllk', 'slpost'].map((cId) => {
                const isSelected = activeTenant.allowedCouriers.includes(cId);
                return (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => onCourierToggle(cId)}
                    className={`p-3 rounded-xl border font-bold uppercase tracking-wider text-left transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-gray-500 hover:border-slate-300'
                    }`}
                  >
                    <span>{cId}</span>
                    {isSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-gray-300" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface FeatureToggleCardProps {
  title: string;
  subtitle: string;
  isUnlocked: boolean;
  onToggle: () => void;
}

const FeatureToggleCard: React.FC<FeatureToggleCardProps> = ({
  title,
  subtitle,
  isUnlocked,
  onToggle
}) => {
  return (
    <div className={`p-3.5 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-3 ${
      isUnlocked ? 'border-emerald-500 bg-emerald-50/50 shadow-xs' : 'border-slate-200 bg-slate-50 opacity-75'
    }`}>
      <div className="space-y-0.5">
        <h4 className="font-bold text-gray-800 text-xs">{title}</h4>
        <p className="text-[10px] text-gray-500">{subtitle}</p>
      </div>

      <button
        type="button"
        onClick={onToggle}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
          isUnlocked 
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
            : 'bg-slate-200 hover:bg-slate-300 text-gray-700'
        }`}
      >
        {isUnlocked ? 'Unlocked' : 'Locked'}
      </button>
    </div>
  );
};
