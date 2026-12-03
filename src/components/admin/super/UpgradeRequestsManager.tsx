import React, { useState, useEffect, useCallback } from 'react';
import { ArrowUpRight, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { getPortalAuthHeaders } from '../../../utils/superAdminAuthHeaders';
import { UpgradeRequestCard, UpgradeRequestItem } from './upgrades/UpgradeRequestCard';

interface UpgradeRequestsManagerProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
  setCentralLimits: (limits: any) => void;
}

export default function UpgradeRequestsManager({
  db,
  onSaveDb,
  triggerStatus,
  setCentralLimits
}: UpgradeRequestsManagerProps) {
  const [requests, setRequests] = useState<UpgradeRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const [overridePlan, setOverridePlan] = useState<Record<string, string>>({});
  const [overrideVariants, setOverrideVariants] = useState<Record<string, string>>({});
  const [overrideBanners, setOverrideBanners] = useState<Record<string, string>>({});
  const [overrideAdminUsers, setOverrideAdminUsers] = useState<Record<string, string>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const res = await fetch(`/api/v1/central/upgrade-requests${query}`, {
        headers: getPortalAuthHeaders(),
        credentials: 'include'
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setError(json?.error || `Failed to load upgrade requests (${res.status}).`);
        return;
      }
      setRequests(Array.isArray(json.requests) ? json.requests : []);
    } catch (err: any) {
      setError(err?.message || 'Network error fetching upgrade requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleReview = async (reqItem: UpgradeRequestItem, decision: 'approved' | 'rejected') => {
    try {
      setSubmittingId(reqItem.id);
      setError(null);

      const overrideLimits: Record<string, number> = {};
      const vVal = Number(overrideVariants[reqItem.id]);
      if (Number.isFinite(vVal) && vVal > 0) overrideLimits.variantsPerProduct = Math.floor(vVal);
      const bVal = Number(overrideBanners[reqItem.id]);
      if (Number.isFinite(bVal) && bVal > 0) overrideLimits.banners = Math.floor(bVal);
      const aVal = Number(overrideAdminUsers[reqItem.id]);
      if (Number.isFinite(aVal) && aVal > 0) overrideLimits.adminUsers = Math.floor(aVal);

      const res = await fetch(`/api/v1/upgrades/${encodeURIComponent(reqItem.id)}/review`, {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          decision,
          reviewNote: (reviewNotes[reqItem.id] || '').trim() || undefined,
          overridePlan: (overridePlan[reqItem.id] || '').trim() || undefined,
          overrideLimits: Object.keys(overrideLimits).length > 0 ? overrideLimits : undefined
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        const msg = json?.error || `Failed to ${decision} request.`;
        setError(msg);
        triggerStatus(msg, 'error');
        return;
      }

      if (decision === 'approved' && json.applied) {
        const applied = json.applied;
        const isCurrentTenant =
          !db.config?.tenantId ||
          db.config.tenantId === reqItem.tenantId ||
          reqItem.tenantId === 'TNT-DEF-001' ||
          reqItem.tenantId === 'default-tenant';

        if (isCurrentTenant && applied.featureLimits) {
          setCentralLimits(applied.featureLimits);
          onSaveDb({
            ...db,
            config: {
              ...db.config,
              tier: applied.tier || db.config.tier,
              limitsActive: applied.limitsActive ?? db.config.limitsActive,
              upgradeRequested: false,
              featureLimits: applied.featureLimits
            }
          });
        }
      }

      triggerStatus(
        json.message || `Request ${reqItem.id} ${decision}.`,
        decision === 'approved' ? 'success' : 'error'
      );
      setExpandedId(null);
      await loadRequests();
    } catch (err: any) {
      const msg = err?.message || 'Error processing upgrade review.';
      setError(msg);
      triggerStatus(msg, 'error');
    } finally {
      setSubmittingId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/85 shadow-xs space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-indigo-600" />
            <span>Plan, Quota & Feature Upgrade Approval Queue</span>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                {pendingCount} Pending
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Review merchant plan upgrades, variant capacity increases, banner slots, admin seat bundles, and feature unlock requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer transition ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            type="button"
            onClick={loadRequests}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading upgrade requests...</span>
        </div>
      ) : requests.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
          No upgrade requests matching filter "{statusFilter}".
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((reqItem) => (
            <UpgradeRequestCard
              key={reqItem.id}
              reqItem={reqItem}
              isExpanded={expandedId === reqItem.id}
              isBusy={submittingId === reqItem.id}
              overridePlanVal={overridePlan[reqItem.id] || ''}
              overrideVariantsVal={overrideVariants[reqItem.id] || ''}
              overrideBannersVal={overrideBanners[reqItem.id] || ''}
              overrideAdminUsersVal={overrideAdminUsers[reqItem.id] || ''}
              reviewNoteVal={reviewNotes[reqItem.id] || ''}
              onToggleExpand={() => setExpandedId(expandedId === reqItem.id ? null : reqItem.id)}
              onReview={(decision) => handleReview(reqItem, decision)}
              onChangeOverridePlan={(val) => setOverridePlan(prev => ({ ...prev, [reqItem.id]: val }))}
              onChangeOverrideVariants={(val) => setOverrideVariants(prev => ({ ...prev, [reqItem.id]: val }))}
              onChangeOverrideBanners={(val) => setOverrideBanners(prev => ({ ...prev, [reqItem.id]: val }))}
              onChangeOverrideAdminUsers={(val) => setOverrideAdminUsers(prev => ({ ...prev, [reqItem.id]: val }))}
              onChangeReviewNote={(val) => setReviewNotes(prev => ({ ...prev, [reqItem.id]: val }))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
