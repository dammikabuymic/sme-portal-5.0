import React from 'react';
import { Send, SlidersHorizontal, Loader2, Lock, Unlock, ShieldAlert, CalendarPlus } from 'lucide-react';
import { CentralVendorSummary } from './CentralVendorsSection';
import { VENDOR_PLANS, VENDOR_LIFECYCLES } from './CentralProvisionVendorForm';
import { AdminViewMode } from '../../../../../types/configSubtypes';
import { ADMIN_VIEW_MODES, ADMIN_VIEW_MODE_DESCRIPTORS } from '../../../../../utils/adminViewMode';

interface CentralVendorsTableProps {
  vendors: CentralVendorSummary[];
  loading: boolean;
  busyTenantId: string | null;
  onLifecycleOrPlanChange: (
    tenantId: string,
    patch: {
      lifecycleStatus?: string;
      planType?: string;
      adminViewMode?: AdminViewMode;
      maxAdminViewMode?: AdminViewMode;
      adminViewLocked?: boolean;
      commitmentExtended?: boolean;
      extendTrialDays?: number;
      downgradeExpiredTrial?: boolean;
    }
  ) => void;
  onIssueInvitation: (tenantId: string) => void;
  onOpenOnboardingMaintenance?: (tenantId: string) => void;
}

export const CentralVendorsTable: React.FC<CentralVendorsTableProps> = ({
  vendors,
  loading,
  busyTenantId,
  onLifecycleOrPlanChange,
  onIssueInvitation,
  onOpenOnboardingMaintenance
}) => {
  if (loading) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading vendor directory...</span>
      </div>
    );
  }

  if (vendors.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
        No vendor tenants provisioned yet. Use Provision Vendor to register the first tenant.
      </div>
    );
  }

  return (
    <>
      {/* Mobile Stacked Card List */}
      <div className="md:hidden space-y-3">
        {vendors.map((v) => {
          const isBusy = busyTenantId === v.id;
          const activeView: AdminViewMode = v.adminViewMode || 'basic';
          const isLocked = Boolean(v.adminViewLocked);
          const isFreeTrial = v.planType === 'free_trial';

          return (
            <div key={v.id} className="p-4 border border-slate-200 rounded-2xl bg-white space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 break-words">{v.name}</div>
                  <div className="text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span className="font-mono tabular-nums break-words">{v.id}</span>
                    {v.domain && <span className="break-words">· {v.domain}</span>}
                    {v.adminEmail && <span className="break-words">· {v.adminEmail}</span>}
                  </div>
                </div>
                <span className="font-mono tabular-nums text-slate-600 font-bold shrink-0">
                  v{v.configVersion}
                </span>
              </div>

              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Commercial Plan
                  </label>
                  <select
                    aria-label={`Commercial plan for ${v.name}`}
                    value={v.planType}
                    disabled={isBusy}
                    onChange={(e) => onLifecycleOrPlanChange(v.id, { planType: e.target.value })}
                    className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                  >
                    {VENDOR_PLANS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Lifecycle
                  </label>
                  <select
                    aria-label={`Lifecycle status for ${v.name}`}
                    value={v.lifecycleStatus}
                    disabled={isBusy}
                    onChange={(e) => onLifecycleOrPlanChange(v.id, { lifecycleStatus: e.target.value })}
                    className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                  >
                    {VENDOR_LIFECYCLES.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Function View
                  </label>
                  <select
                    aria-label={`Function view mode for ${v.name}`}
                    value={activeView}
                    disabled={isBusy}
                    onChange={(e) => onLifecycleOrPlanChange(v.id, { adminViewMode: e.target.value as AdminViewMode })}
                    className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                  >
                    {ADMIN_VIEW_MODES.map(m => (
                      <option key={m} value={m}>{ADMIN_VIEW_MODE_DESCRIPTORS[m].shortLabel}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onLifecycleOrPlanChange(v.id, { adminViewLocked: !isLocked })}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isLocked
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {isLocked ? <Lock className="w-3.5 h-3.5 shrink-0" /> : <Unlock className="w-3.5 h-3.5 shrink-0" />}
                  <span>{isLocked ? 'Locked' : 'Unlocked'}</span>
                </button>
              </div>

              {isFreeTrial && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className={`font-semibold tabular-nums ${v.isTrialExpired ? 'text-rose-700' : 'text-slate-600'}`}>
                    {v.isTrialExpired
                      ? 'Trial Expired'
                      : typeof v.trialDaysRemaining === 'number'
                        ? `Trial: ${v.trialDaysRemaining}d left`
                        : 'Free Trial'}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {v.isTrialExpired && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onLifecycleOrPlanChange(v.id, { downgradeExpiredTrial: true })}
                        className="px-2 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <ShieldAlert className="w-3 h-3 shrink-0" />
                        <span>Restrict Basic</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onLifecycleOrPlanChange(v.id, { extendTrialDays: 30 })}
                      className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <CalendarPlus className="w-3 h-3 shrink-0" />
                      <span>+30d Trial</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div>
                  <span className={`font-semibold ${v.onboardingStatus === 'COMPLETED' ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {v.onboardingStatus}
                  </span>
                  {v.invitationActive && <span className="ml-1.5 text-slate-500">· Invite active</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onIssueInvitation(v.id)}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3 h-3 shrink-0" />
                    <span>Invite</span>
                  </button>
                  {onOpenOnboardingMaintenance && (
                    <button
                      type="button"
                      onClick={() => onOpenOnboardingMaintenance(v.id)}
                      className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3 h-3 shrink-0" />
                      <span>Configure</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl">
        <table className="w-full min-w-[920px] text-left border-collapse text-xs">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="py-3 px-4 font-semibold">Tenant &amp; Identity</th>
              <th className="py-3 px-4 font-semibold">Commercial Plan</th>
              <th className="py-3 px-4 font-semibold">Function View &amp; Trial</th>
              <th className="py-3 px-4 font-semibold">Lifecycle</th>
              <th className="py-3 px-4 font-semibold">Onboarding</th>
              <th className="py-3 px-4 font-semibold text-right">Config Ver</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {vendors.map((v) => {
              const isBusy = busyTenantId === v.id;
              const activeView: AdminViewMode = v.adminViewMode || 'basic';
              const isLocked = Boolean(v.adminViewLocked);
              const isFreeTrial = v.planType === 'free_trial';

              return (
                <tr key={v.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{v.name}</div>
                    <div className="text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span className="font-mono tabular-nums">{v.id}</span>
                      {v.domain && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{v.domain}</span>
                        </>
                      )}
                      {v.adminEmail && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{v.adminEmail}</span>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Commercial plan for ${v.name}`}
                      value={v.planType}
                      disabled={isBusy}
                      onChange={(e) => onLifecycleOrPlanChange(v.id, { planType: e.target.value })}
                      className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                    >
                      {VENDOR_PLANS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Function view mode for ${v.name}`}
                        value={activeView}
                        disabled={isBusy}
                        onChange={(e) => onLifecycleOrPlanChange(v.id, { adminViewMode: e.target.value as AdminViewMode })}
                        className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                      >
                        {ADMIN_VIEW_MODES.map(m => (
                          <option key={m} value={m}>{ADMIN_VIEW_MODE_DESCRIPTORS[m].shortLabel}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={isBusy}
                        title={isLocked ? 'Unlock merchant view switching' : 'Lock merchant view switching'}
                        onClick={() => onLifecycleOrPlanChange(v.id, { adminViewLocked: !isLocked })}
                        className={`p-1.5 rounded-lg border cursor-pointer shrink-0 ${
                          isLocked
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    {isFreeTrial && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                        <span className={`font-medium tabular-nums ${v.isTrialExpired ? 'text-rose-700' : 'text-slate-500'}`}>
                          {v.isTrialExpired
                            ? 'Trial expired'
                            : typeof v.trialDaysRemaining === 'number'
                              ? `${v.trialDaysRemaining}d trial left`
                              : 'Free trial'}
                        </span>
                        {v.isTrialExpired && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onLifecycleOrPlanChange(v.id, { downgradeExpiredTrial: true })}
                            className="px-1.5 py-0.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 rounded text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                          >
                            Restrict Basic
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onLifecycleOrPlanChange(v.id, { extendTrialDays: 30 })}
                          className="px-1.5 py-0.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                        >
                          +30d
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Lifecycle status for ${v.name}`}
                      value={v.lifecycleStatus}
                      disabled={isBusy}
                      onChange={(e) => onLifecycleOrPlanChange(v.id, { lifecycleStatus: e.target.value })}
                      className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
                    >
                      {VENDOR_LIFECYCLES.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`font-semibold ${v.onboardingStatus === 'COMPLETED' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {v.onboardingStatus}
                    </span>
                    {v.invitationActive && <div className="text-slate-500">Invite active</div>}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    v{v.configVersion}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onIssueInvitation(v.id)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap text-left cursor-pointer"
                      >
                        <Send className="w-3 h-3 shrink-0" />
                        <span>Invite</span>
                      </button>
                      {onOpenOnboardingMaintenance && (
                        <button
                          type="button"
                          onClick={() => onOpenOnboardingMaintenance(v.id)}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap text-left cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3 h-3 shrink-0" />
                          <span>Configure</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
};
