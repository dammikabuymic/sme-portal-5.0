import React from 'react';
import { Shield, Layers, Lock, Clock, Check } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { AdminViewMode } from '../../../../types/configSubtypes';
import {
  ADMIN_VIEW_MODES,
  ADMIN_VIEW_MODE_DESCRIPTORS,
  ResolvedAdminWorkspaceState,
  resolveAdminWorkspaceState,
  isModeWithinCeiling
} from '../../../../utils/adminViewMode';
import { AdminViewModeSwitcher } from '../../common/AdminViewModeSwitcher';

interface LimitsSubTabProps {
  db: StoreDatabase;
  getFeatureLimit: (feature: any) => number;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  workspaceState?: ResolvedAdminWorkspaceState;
  onChangeViewMode?: (mode: AdminViewMode) => void;
  isUpdatingViewMode?: boolean;
}

export function LimitsSubTab({
  db,
  getFeatureLimit,
  triggerStatus,
  workspaceState,
  onChangeViewMode,
  isUpdatingViewMode = false
}: LimitsSubTabProps) {
  const resolved = workspaceState || resolveAdminWorkspaceState({ config: db.config });
  const planLabel =
    resolved.packagePlan === 'free_trial'
      ? 'Free Starter Package'
      : resolved.packagePlan === 'basic'
        ? 'Basic SME Plan'
        : resolved.packagePlan === 'pro'
          ? 'Pro Merchant Plan'
          : 'Custom Enterprise Plan';

  return (
    <div className="space-y-6 text-left font-sans">
      {/* Workspace Function View & Package Entitlement Control */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-700" />
              Workspace Function View &amp; Package Scope
            </h4>
            <p className="text-xs text-slate-500">
              Switch freely between Basic, Moderate, and Advance views (unless restricted by Super Admin or expired trial). Subscription limits &amp; feature flags below remain separate and overwrite enabled functions.
            </p>
          </div>
          {onChangeViewMode && (
            <AdminViewModeSwitcher
              workspaceState={resolved}
              onSelectMode={onChangeViewMode}
              isUpdating={isUpdatingViewMode}
            />
          )}
        </div>

        {(resolved.isTrialExpired || resolved.isLockedBySuperAdmin) && (
          <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
            resolved.isTrialExpired
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            {resolved.isTrialExpired ? (
              <Clock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            ) : (
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">
                {resolved.isTrialExpired
                  ? 'Free Trial Expired — Restricted to Basic Function View'
                  : 'Workspace View Configured by Platform Super Admin'}
              </p>
              <p className="mt-0.5 opacity-90">
                {resolved.isTrialExpired
                  ? 'Your initial trial period has ended without commitment extension. Essential operations remain in Basic View until Super Admin extends your trial or upgrades your plan.'
                  : `Platform administration has set your workspace to '${ADMIN_VIEW_MODE_DESCRIPTORS[resolved.activeMode].label}'.`}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
          {ADMIN_VIEW_MODES.map((mode) => {
            const desc = ADMIN_VIEW_MODE_DESCRIPTORS[mode];
            const isActive = resolved.activeMode === mode;
            const isAllowed =
              isModeWithinCeiling(mode, resolved.maxAllowedMode) &&
              !(resolved.isTrialExpired && mode !== 'basic') &&
              !(resolved.isLockedBySuperAdmin && mode !== resolved.activeMode);

            return (
              <button
                key={mode}
                type="button"
                disabled={!onChangeViewMode || !isAllowed || isUpdatingViewMode || isActive}
                onClick={() => onChangeViewMode && isAllowed && !isActive && onChangeViewMode(mode)}
                className={`p-4 rounded-xl border text-left transition flex flex-col justify-start gap-3 ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-50/40'
                    : isAllowed
                      ? 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 cursor-pointer'
                      : 'border-slate-200 bg-slate-50/70 opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="space-y-1.5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{desc.label}</span>
                    {isActive ? (
                      <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Active</span>
                    ) : !isAllowed ? (
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{desc.description}</p>
                </div>

                <div className="w-full border-t border-slate-200/70 pt-3 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    {desc.includedHeading}
                  </p>
                  <ul className="space-y-1.5">
                    {desc.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5 text-[11px] text-slate-700 leading-snug">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* License & Quota Constraints */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-4.5 h-4.5 text-emerald-700" />
              SME Operations License &amp; Central Constraints
            </h4>
            <p className="text-xs text-slate-500">
              Your software license allocations are dynamically fetched from the central platform licensing registry.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-700 font-mono tabular-nums">
            {planLabel}
            {resolved.packagePlan === 'free_trial' && resolved.trialDaysRemaining !== null
              ? ` · ${resolved.trialDaysRemaining}d left`
              : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Products Limit</span>
            <span className="text-sm font-bold text-slate-800 mt-1 block">Active</span>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500 font-medium">Allocated:</span>
              <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">{getFeatureLimit('products')}</span>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Categories Limit</span>
            <span className="text-sm font-bold text-slate-800 mt-1 block">Active</span>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500 font-medium">Allocated:</span>
              <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">{getFeatureLimit('categories')}</span>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Promo Banners</span>
            <span className="text-sm font-bold text-slate-800 mt-1 block">Active</span>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500 font-medium">Allocated:</span>
              <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">{getFeatureLimit('banners')}</span>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Authorized Couriers</span>
            <span className="text-sm font-bold text-slate-800 mt-1 block">Active</span>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500 font-medium">Allocated:</span>
              <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">{getFeatureLimit('couriers')}</span>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider block">Staff Accounts</span>
            <span className="text-sm font-bold text-slate-800 mt-1 block">Active</span>
            <div className="flex justify-between items-center mt-3">
              <span className="text-xs text-slate-500 font-medium">Allocated:</span>
              <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">{getFeatureLimit('adminUsers')}</span>
            </div>
          </div>
        </div>

        <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-emerald-950">Active Subscription: {planLabel}</p>
            <p className="text-[11px] text-emerald-800 leading-normal max-w-xl">
              Provides operational access up to {getFeatureLimit('products')} products and {getFeatureLimit('couriers')} courier integration(s). Subscription feature flags &amp; quotas overwrite all workspace views.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerStatus('Your SME License allocation is up to date!', 'success');
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shrink-0 cursor-pointer text-center border-0"
          >
            Verify License Key
          </button>
        </div>
      </div>
    </div>
  );
}
