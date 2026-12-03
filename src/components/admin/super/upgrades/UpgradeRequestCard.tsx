import React from 'react';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';

export interface UpgradeRequestItem {
  id: string;
  installationId: string;
  tenantId: string;
  storeName?: string;
  requestType: string;
  currentPlan: string;
  targetPlan?: string;
  requestedBundle?: number;
  requestedLimits?: Record<string, number>;
  requestedFeatures?: string[];
  requesterEmail: string;
  requesterName?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  appliedPlan?: string;
  appliedLimits?: Record<string, number>;
}

const PLAN_OPTIONS = [
  { value: '', label: 'Use Requested / Default Plan' },
  { value: 'free_trial', label: 'Free Trial (Starter)' },
  { value: 'basic', label: 'Basic SME' },
  { value: 'pro', label: 'Pro Scale' },
  { value: 'custom', label: 'Enterprise Custom (Unlimited)' }
];

interface UpgradeRequestCardProps {
  reqItem: UpgradeRequestItem;
  isExpanded: boolean;
  isBusy: boolean;
  overridePlanVal: string;
  overrideVariantsVal: string;
  overrideBannersVal: string;
  overrideAdminUsersVal: string;
  reviewNoteVal: string;
  onToggleExpand: () => void;
  onReview: (decision: 'approved' | 'rejected') => void;
  onChangeOverridePlan: (val: string) => void;
  onChangeOverrideVariants: (val: string) => void;
  onChangeOverrideBanners: (val: string) => void;
  onChangeOverrideAdminUsers: (val: string) => void;
  onChangeReviewNote: (val: string) => void;
}

export const UpgradeRequestCard: React.FC<UpgradeRequestCardProps> = ({
  reqItem,
  isExpanded,
  isBusy,
  overridePlanVal,
  overrideVariantsVal,
  overrideBannersVal,
  overrideAdminUsersVal,
  reviewNoteVal,
  onToggleExpand,
  onReview,
  onChangeOverridePlan,
  onChangeOverrideVariants,
  onChangeOverrideBanners,
  onChangeOverrideAdminUsers,
  onChangeReviewNote
}) => {
  const isPending = reqItem.status === 'pending';

  return (
    <div
      className={`border rounded-2xl p-4 transition-all ${
        isPending ? 'border-amber-200 bg-amber-50/20' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-900">{reqItem.id}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                reqItem.status === 'pending'
                  ? 'bg-amber-100 text-amber-800'
                  : reqItem.status === 'approved'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {reqItem.status}
            </span>
            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
              {reqItem.requestType}
            </span>
            <span className="text-xs font-semibold text-slate-700">
              {reqItem.storeName || reqItem.tenantId}
            </span>
            <span className="text-[11px] font-mono text-slate-400">({reqItem.tenantId})</span>
          </div>

          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Requested by: <strong className="text-slate-800">{reqItem.requesterEmail}</strong>
            </span>
            <span>
              Plan: <strong className="uppercase">{reqItem.currentPlan}</strong>
              {reqItem.targetPlan ? (
                <>
                  {' -> '}
                  <strong className="uppercase text-indigo-700">{reqItem.targetPlan}</strong>
                </>
              ) : null}
            </span>
            {reqItem.requestedBundle ? (
              <span>
                Admin Bundle: <strong>+{reqItem.requestedBundle} seats</strong>
              </span>
            ) : null}
            <span className="text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(reqItem.requestedAt).toLocaleString()}
            </span>
          </div>

          {reqItem.requestedLimits && Object.keys(reqItem.requestedLimits).length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {Object.entries(reqItem.requestedLimits).map(([k, v]) => (
                <span key={k} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-mono">
                  {k}: {String(v)}
                </span>
              ))}
            </div>
          )}

          {Array.isArray(reqItem.requestedFeatures) && reqItem.requestedFeatures.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {reqItem.requestedFeatures.map((feat) => (
                <span key={feat} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-semibold">
                  +{feat}
                </span>
              ))}
            </div>
          )}

          {reqItem.note && (
            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 mt-1">
              "{reqItem.note}"
            </p>
          )}

          {!isPending && reqItem.reviewedBy && (
            <p className="text-[11px] text-slate-500 pt-1">
              Reviewed by <strong>{reqItem.reviewedBy}</strong>
              {reqItem.reviewedAt ? ` on ${new Date(reqItem.reviewedAt).toLocaleString()}` : ''}
              {reqItem.reviewNote ? ` — Note: ${reqItem.reviewNote}` : ''}
              {reqItem.appliedPlan ? ` (Activated: ${reqItem.appliedPlan})` : ''}
            </p>
          )}
        </div>

        {isPending && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleExpand}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
            >
              {isExpanded ? 'Hide Overrides' : 'Customize & Review'}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onReview('approved')}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onReview('rejected')}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
          </div>
        )}
      </div>

      {isPending && isExpanded && (
        <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Override Plan</label>
            <select
              value={overridePlanVal}
              onChange={(e) => onChangeOverridePlan(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800"
            >
              {PLAN_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Variants / Product</label>
            <input
              type="number"
              min={1}
              placeholder={String(reqItem.requestedLimits?.variantsPerProduct || 'Auto')}
              value={overrideVariantsVal}
              onChange={(e) => onChangeOverrideVariants(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Max Banners</label>
            <input
              type="number"
              min={1}
              placeholder={String(reqItem.requestedLimits?.banners || 'Auto')}
              value={overrideBannersVal}
              onChange={(e) => onChangeOverrideBanners(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Max Admin Users</label>
            <input
              type="number"
              min={1}
              placeholder={String(reqItem.requestedLimits?.adminUsers || 'Auto')}
              value={overrideAdminUsersVal}
              onChange={(e) => onChangeOverrideAdminUsers(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Reviewer Note</label>
            <input
              type="text"
              placeholder="Optional approval / rejection note"
              value={reviewNoteVal}
              onChange={(e) => onChangeReviewNote(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
};
