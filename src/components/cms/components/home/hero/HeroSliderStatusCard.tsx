import React from 'react';
import { Sparkles, ShieldCheck, Clock } from 'lucide-react';

interface HeroSliderStatusCardProps {
  isEntitled: boolean;
  entitlementStatus: string;
  isSuperAdmin: boolean;
  daysRemaining: number;
  trialEndsAt?: string;
  onRequestUpgrade: () => void;
  onApproveTrial: () => void;
  onRevokeTrial: () => void;
}

export const HeroSliderStatusCard: React.FC<HeroSliderStatusCardProps> = ({
  isEntitled,
  entitlementStatus,
  isSuperAdmin,
  daysRemaining,
  trialEndsAt,
  onRequestUpgrade,
  onApproveTrial,
  onRevokeTrial
}) => {
  return (
    <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-md border border-indigo-900/40 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Multi-Slide Hero Carousel</h3>
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                isEntitled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              }`}>
                {isEntitled ? 'Active Trial Entitled' : entitlementStatus === 'pending' ? 'Pending Super Admin Approval' : 'Upgrade Required'}
              </span>
            </div>
            <p className="text-xs text-indigo-200/80 mt-1">
              Display high-impact multiple rotating slides with custom background photography, localized messaging, and call-to-actions.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {!isEntitled && entitlementStatus !== 'pending' && (
            <button
              type="button"
              onClick={onRequestUpgrade}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Request 3-Month Free Trial</span>
            </button>
          )}

          {isSuperAdmin && entitlementStatus === 'pending' && (
            <button
              type="button"
              onClick={onApproveTrial}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Approve & Activate 3-Month Trial</span>
            </button>
          )}

          {isSuperAdmin && isEntitled && (
            <button
              type="button"
              onClick={onRevokeTrial}
              className="px-3 py-1.5 bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 border border-rose-500/40 text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Revoke Trial
            </button>
          )}
        </div>
      </div>

      {isEntitled && (
        <div className="pt-3 border-t border-indigo-800/40 flex flex-wrap items-center gap-6 text-xs text-indigo-200">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Days Remaining: <strong className="text-white font-mono text-sm">{daysRemaining} days</strong></span>
          </div>
          {trialEndsAt && (
            <div>
              <span>Trial Expires: <strong className="text-white font-mono">{new Date(trialEndsAt).toLocaleDateString()}</strong></span>
            </div>
          )}
          <div className="text-[11px] text-indigo-300/80">
            Trial start begins strictly upon Super Admin approval.
          </div>
        </div>
      )}
    </div>
  );
};
