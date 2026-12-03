import React, { useEffect, useState } from 'react';
import { Layers, Lock, ShieldAlert, CheckCircle2, Clock, Save, Calendar } from 'lucide-react';
import { AdminViewMode } from '../../../../types/configSubtypes';
import { TenantWorkspacePolicySummary } from './adminProfileTypes';

interface AdminWorkspaceViewControlCardProps {
  policies: Record<string, TenantWorkspacePolicySummary>;
  selectedTenantId: string;
  setSelectedTenantId: (tenantId: string) => void;
  savingWorkspacePolicy: boolean;
  onSaveWorkspacePolicy: (payload: {
    tenantId: string;
    maxAdminViewMode: AdminViewMode;
    adminViewMode: AdminViewMode;
    adminViewLocked: boolean;
    commitmentExtended: boolean;
    extendTrialDays?: number;
  }) => Promise<void>;
}

const VIEW_RESTRICTION_OPTIONS: Array<{
  maxMode: AdminViewMode;
  title: string;
  subtitle: string;
  badge: string;
}> = [
  {
    maxMode: 'complete',
    title: 'Unrestricted (Basic, Moderate & Advance Views)',
    subtitle: 'Store admin can freely toggle between all three dashboard complexity views.',
    badge: 'All 3 Views'
  },
  {
    maxMode: 'moderate',
    title: 'Restrict Advance View (Basic & Moderate Only)',
    subtitle: 'Blocks Advance View (Staff Roles, Glossary, Audit Trail, Integrity Tools).',
    badge: 'Advance Restricted'
  },
  {
    maxMode: 'basic',
    title: 'Restrict Moderate & Advance Views (Basic Only)',
    subtitle: 'Locks store admin strictly to essential daily Basic operations.',
    badge: 'Basic Only'
  }
];

export const AdminWorkspaceViewControlCard: React.FC<AdminWorkspaceViewControlCardProps> = ({
  policies,
  selectedTenantId,
  setSelectedTenantId,
  savingWorkspacePolicy,
  onSaveWorkspacePolicy
}) => {
  const tenantIds = Object.keys(policies);
  const currentPolicy = policies[selectedTenantId] || (tenantIds.length > 0 ? policies[tenantIds[0]] : null);

  const [maxMode, setMaxMode] = useState<AdminViewMode>('complete');
  const [activeMode, setActiveMode] = useState<AdminViewMode>('basic');
  const [locked, setLocked] = useState<boolean>(false);
  const [commitmentExtended, setCommitmentExtended] = useState<boolean>(false);

  useEffect(() => {
    if (!currentPolicy) return;
    setMaxMode(currentPolicy.maxAllowedMode || 'complete');
    setActiveMode(currentPolicy.activeMode || 'basic');
    setLocked(Boolean(currentPolicy.isLockedBySuperAdmin));
    setCommitmentExtended(Boolean(currentPolicy.commitmentExtended));
  }, [
    currentPolicy?.tenantId,
    currentPolicy?.maxAllowedMode,
    currentPolicy?.activeMode,
    currentPolicy?.isLockedBySuperAdmin,
    currentPolicy?.commitmentExtended
  ]);

  const handleSelectMaxMode = (nextMax: AdminViewMode) => {
    setMaxMode(nextMax);
    const weight: Record<AdminViewMode, number> = { basic: 1, moderate: 2, complete: 3 };
    if (weight[activeMode] > weight[nextMax]) {
      setActiveMode(nextMax);
    }
  };

  if (!currentPolicy) return null;

  return (
    <div
      id="superadmin-workspace-view-control"
      className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-5 text-left"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-700" />
            Admin Dashboard View Access Control (Per Store Tenant)
          </h4>
          <p className="text-xs text-slate-500 max-w-3xl">
            Restrict or unlock Moderate and Advance Function Views for any Store Admin. Subscription-tier features and quotas remain enforced separately and always override view capabilities.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="view-control-tenant-select" className="text-[11px] font-bold text-slate-500 uppercase">
            Target Tenant:
          </label>
          <select
            id="view-control-tenant-select"
            value={currentPolicy.tenantId}
            onChange={(e) => setSelectedTenantId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {tenantIds.map((tid) => (
              <option key={tid} value={tid}>
                {policies[tid]?.name || tid} ({tid})
              </option>
            ))}
          </select>
        </div>
      </div>

      {currentPolicy.isTrialExpired && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2 text-rose-900">
            <Clock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Free Trial Expired Without Commitment Extension</p>
              <p className="text-[11px] text-rose-700">
                Tenant workspace is currently clamped to Basic View. Extend trial (+30d) or mark commitment extended to restore Moderate/Advance switching.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={savingWorkspacePolicy}
            onClick={() =>
              onSaveWorkspacePolicy({
                tenantId: currentPolicy.tenantId,
                maxAdminViewMode: maxMode,
                adminViewMode: activeMode,
                adminViewLocked: false,
                commitmentExtended: true,
                extendTrialDays: 30
              })
            }
            className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border-0 whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5" />
            Extend Trial (+30d) &amp; Unlock
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {VIEW_RESTRICTION_OPTIONS.map((opt) => {
          const isSelected = maxMode === opt.maxMode;
          return (
            <button
              key={opt.maxMode}
              type="button"
              onClick={() => handleSelectMaxMode(opt.maxMode)}
              className={`p-4 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                isSelected
                  ? opt.maxMode === 'complete'
                    ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-500/30'
                    : opt.maxMode === 'moderate'
                      ? 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-500/30'
                      : 'border-rose-500 bg-rose-50/50 ring-1 ring-rose-500/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <span className="text-xs font-bold text-slate-900 leading-snug">{opt.title}</span>
                {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{opt.subtitle}</p>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider w-fit px-2 py-0.5 rounded-md ${
                  opt.maxMode === 'complete'
                    ? 'bg-emerald-100 text-emerald-800'
                    : opt.maxMode === 'moderate'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                }`}
              >
                {opt.badge}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            Active Default View for Store Admin
          </label>
          <select
            value={activeMode}
            onChange={(e) => setActiveMode(e.target.value as AdminViewMode)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="basic">Basic Function View</option>
            <option value="moderate" disabled={maxMode === 'basic'}>
              Moderate Function View {maxMode === 'basic' ? '(Restricted)' : ''}
            </option>
            <option value="complete" disabled={maxMode !== 'complete'}>
              Advance (Complete) Function View {maxMode !== 'complete' ? '(Restricted)' : ''}
            </option>
          </select>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
          <input
            type="checkbox"
            checked={locked}
            onChange={(e) => setLocked(e.target.checked)}
            className="mt-0.5 accent-emerald-600"
          />
          <div>
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <Lock className="w-3 h-3 text-amber-600" />
              Lock Active View
            </div>
            <p className="text-[11px] text-slate-500">
              Prevents store admin from switching even among permitted views.
            </p>
          </div>
        </label>

        <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
          <input
            type="checkbox"
            checked={commitmentExtended}
            onChange={(e) => setCommitmentExtended(e.target.checked)}
            className="mt-0.5 accent-emerald-600"
          />
          <div>
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-emerald-700" />
              Commitment Extended
            </div>
            <p className="text-[11px] text-slate-500">
              Allows view switching even after free trial window ends.
            </p>
          </div>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
        <p className="text-[11px] text-slate-500">
          Plan: <strong className="text-slate-700 uppercase">{currentPolicy.planType}</strong> · Active View:{' '}
          <strong className="text-slate-700 uppercase">{currentPolicy.activeMode === 'complete' ? 'Advance' : currentPolicy.activeMode}</strong>
        </p>
        <button
          type="button"
          disabled={savingWorkspacePolicy}
          onClick={() =>
            onSaveWorkspacePolicy({
              tenantId: currentPolicy.tenantId,
              maxAdminViewMode: maxMode,
              adminViewMode: activeMode,
              adminViewLocked: locked,
              commitmentExtended
            })
          }
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer border-0 shadow-xs"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{savingWorkspacePolicy ? 'Saving View Access...' : 'Apply View Access Policy'}</span>
        </button>
      </div>
    </div>
  );
};
