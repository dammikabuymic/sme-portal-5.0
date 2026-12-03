import React, { useState } from 'react';
import { Lock, Sparkles, ArrowRight, X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { getPortalAuthHeaders } from '../../utils/superAdminAuthHeaders';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName?: string;
  description?: string;
  onSubmitted?: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  isOpen,
  onClose,
  featureName = 'Pro Capability',
  description = 'This feature requires an upgraded SaaS subscription plan. Submit a tier upgrade request to your Platform Super Admin to unlock advanced automation and online growth tools.',
  onSubmitted
}) => {
  const [selectedPlan, setSelectedPlan] = useState<'basic' | 'pro' | 'custom'>('pro');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSubmitRequest = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/upgrades/request', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          requestType: 'plan_upgrade',
          targetPlan: selectedPlan,
          note: note.trim() || `Requesting ${selectedPlan.toUpperCase()} tier upgrade to unlock ${featureName}.`
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setFeedback({
          type: 'error',
          text: json?.error || json?.message || `Failed to submit upgrade request (HTTP ${res.status}).`
        });
        return;
      }
      setFeedback({
        type: 'success',
        text: json?.message || 'Upgrade request submitted for Super Admin approval. Capabilities remain locked until approved.'
      });
      onSubmitted?.();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Network error submitting upgrade request.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-emerald-100 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-4 sm:p-6 pr-12 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-2 sm:mb-3">
            <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Plan Upgrade Required</span>
          </div>
          <h3 className="text-lg sm:text-2xl font-bold text-white">{featureName}</h3>
        </div>

        <div className="p-4 sm:p-6 space-y-4 text-gray-700">
          <p className="text-xs sm:text-sm leading-relaxed text-gray-600">
            {description}
          </p>

          {feedback && (
            <div
              className={`rounded-xl p-3 text-xs font-semibold flex items-start gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="bg-amber-50 rounded-xl p-4 border border-amber-200/60 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Super Admin Approval Workflow</span>
            </div>
            <ul className="text-xs text-amber-800 space-y-1 pl-6 list-disc">
              <li>Free Trial includes Unlimited Monthly Orders, COD & Bank Transfer</li>
              <li>Single Courier Dispatch Adapter (Koombiyo) & 50 SKU Limit</li>
              <li>Paid tiers activate once reviewed and approved by Platform Super Admin</li>
            </ul>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1">
                Requested Target Plan
              </label>
              <select
                value={selectedPlan}
                onChange={(e) => setSelectedPlan(e.target.value as 'basic' | 'pro' | 'custom')}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="basic">Basic SME Plan (Up to 250 SKUs, 3 Banners, Multi-Courier)</option>
                <option value="pro">Pro Merchant Tier (Up to 2,000 SKUs, 10 Banners, All IPGs & WhatsApp)</option>
                <option value="custom">Custom Enterprise (Unlimited Scale & Quotas)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1">
                Request Note for Super Admin
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Unlock ${featureName} for our store`}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
              <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>PayHere / WEBXPAY / Genie</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>1-Click Express WhatsApp</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Multi-Courier Dispatch</span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-700 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Expanded Catalog Quotas</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-center sm:justify-between gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors cursor-pointer"
          >
            {feedback?.type === 'success' ? 'Close' : 'Cancel'}
          </button>

          {feedback?.type !== 'success' && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitRequest}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <span>{submitting ? 'Submitting...' : 'Submit Upgrade Request'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
