import React, { useState } from 'react';
import { X, Zap, CheckCircle2, Layers, Sparkles } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { generateAuditLogId } from '../../../../utils/idGenerator';
import { getPortalAuthHeaders } from '../../../../utils/superAdminAuthHeaders';

interface UpgradePlanRequestModalProps {
  db: StoreDatabase;
  onClose: () => void;
  onSaveDb: (updatedDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  currentVariantCount?: number;
}

export const UpgradePlanRequestModal: React.FC<UpgradePlanRequestModalProps> = ({
  db,
  onClose,
  onSaveDb,
  triggerStatus,
  currentVariantCount = 2
}) => {
  const [selectedTargetTier, setSelectedTargetTier] = useState<'pro_10' | 'enterprise_20'>('enterprise_20');
  const [requestNote, setRequestNote] = useState('Requesting variant matrix capacity expansion for multi-attribute products.');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitUpgradeRequest = async () => {
    setIsSubmitting(true);
    const targetLimit = selectedTargetTier === 'enterprise_20' ? 20 : 10;
    const targetPlan = selectedTargetTier === 'enterprise_20' ? 'pro' : 'basic';
    try {
      const res = await fetch('/api/v1/upgrades/request', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          requestType: 'variant_capacity',
          targetPlan,
          requestedLimits: { variantsPerProduct: targetLimit },
          note: requestNote.trim() || `Requesting expansion up to ${targetLimit} variants per product.`
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        triggerStatus(json?.error || `Failed to submit upgrade request (HTTP ${res.status}).`, 'error');
        return;
      }

      // Mark visual pending indicator without prematurely unlocking paid limits
      const updatedDb = {
        ...db,
        config: {
          ...db.config,
          upgradeRequested: true
        },
        auditLogs: [
          {
            id: generateAuditLogId(),
            user: 'Merchant Admin',
            action: 'Variant Capacity Upgrade Requested',
            details: `Requested variant quota expansion to ${targetLimit} variants per product (${json.request?.id || 'pending'}). Awaiting Super Admin approval.`,
            timestamp: new Date().toISOString()
          },
          ...(db.auditLogs || [])
        ]
      };

      onSaveDb(updatedDb);
      triggerStatus(`Upgrade request for ${targetLimit} variants submitted for Super Admin approval.`, 'success');
      onClose();
    } catch (err: any) {
      triggerStatus(err?.message || 'Network error submitting variant capacity upgrade request.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-sans text-left">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 animate-scale-up">
        <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-indigo-950 p-4 sm:p-6 pr-12 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white rounded-full p-1.5 transition cursor-pointer border-0"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-3 h-3 fill-slate-950" /> SME Tier Capacity Request
            </span>
          </div>

          <h3 className="text-lg sm:text-xl font-black text-white">Request Variable Product Capacity Upgrade</h3>
          <p className="text-[11px] sm:text-xs text-slate-300 mt-1 leading-relaxed">
            Your current tier limits product variations. Submit an expansion request to Platform Super Admin to unlock up to 20 variable product variants per parent product.
          </p>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-3.5 sm:p-4 flex items-start gap-3 text-amber-950 text-xs">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0 font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-amber-900">Variant Capacity Threshold Reached</p>
              <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                You currently have {currentVariantCount} variants defined. Paid capacity unlocks immediately after Platform Super Admin approves your request.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-black text-slate-800 uppercase tracking-wider">
              Select Requested Capacity Tier:
            </label>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => setSelectedTargetTier('enterprise_20')}
                className={`p-3.5 sm:p-4 rounded-2xl border-2 transition text-left cursor-pointer flex flex-col sm:flex-row items-start justify-between gap-2.5 sm:gap-3 ${
                  selectedTargetTier === 'enterprise_20'
                    ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-sm text-slate-900">Pro Matrix Tier</span>
                    <span className="bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                      Recommended
                    </span>
                  </div>
                  <p className="text-xs font-bold text-emerald-800 mt-1">Up to 20 Variable Product Variants</p>
                  <ul className="text-[11px] text-slate-500 mt-2 space-y-1 font-sans">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Full Combinatorial Attribute Matrix Generator</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Automated Structured SKU Pattern Formatting</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Bulk List Price & Discounted Sale Price Management</span>
                    </li>
                  </ul>
                </div>
                <div className="text-left sm:text-right shrink-0 flex sm:block items-center gap-2 pt-1 sm:pt-0">
                  <span className="text-xs font-black text-slate-900 block">Pro Tier</span>
                  <span className="text-[10px] text-slate-400">20 Sub-SKUs</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTargetTier('pro_10')}
                className={`p-3.5 sm:p-4 rounded-2xl border-2 transition text-left cursor-pointer flex flex-col sm:flex-row items-start justify-between gap-2.5 sm:gap-3 ${
                  selectedTargetTier === 'pro_10'
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-sm text-slate-900">Basic Growth Tier</span>
                  </div>
                  <p className="text-xs font-bold text-indigo-800 mt-1">Up to 10 Variable Product Variants</p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Standard multi-attribute support for mid-size spice & organic catalog lineups.
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0 flex sm:block items-center gap-2 pt-1 sm:pt-0">
                  <span className="text-xs font-black text-slate-900 block">Basic Tier</span>
                  <span className="text-[10px] text-slate-400">10 Sub-SKUs</span>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Super Admin Request Note
            </label>
            <input
              type="text"
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600/30 font-sans"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer border-0"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmitUpgradeRequest}
              disabled={isSubmitting}
              className="px-4 sm:px-5 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer border-0 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Submitting Request...</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Request {selectedTargetTier === 'enterprise_20' ? '20' : '10'} Variants Upgrade</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
