import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { UpgradeModal } from './UpgradeModal';

interface UpgradeBannerProps {
  featureKey: string;
  featureName: string;
  isUnlocked?: boolean;
  children: React.ReactNode;
  description?: string;
  compact?: boolean;
}

export const UpgradeBanner: React.FC<UpgradeBannerProps> = ({
  featureName,
  isUnlocked = false,
  children,
  description,
  compact = false
}) => {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  if (isUnlocked) {
    return <>{children}</>;
  }

  if (compact) {
    return (
      <>
        <button 
          onClick={() => setShowUpgradeModal(true)}
          className="w-full opacity-80 hover:opacity-100 bg-amber-50/80 hover:bg-amber-100/80 text-amber-900 border border-amber-200/80 border-dashed p-3 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium transition-all group text-center sm:text-left"
        >
          <div className="flex items-center justify-center sm:justify-start gap-2 min-w-0">
            <Lock className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform shrink-0" />
            <span className="break-words">{featureName}</span>
          </div>
          <span className="bg-amber-200/80 text-amber-900 px-2.5 py-0.5 rounded-full font-bold text-[10px] tracking-wide uppercase shrink-0">
            🔒 Upgrade Plan
          </span>
        </button>

        <UpgradeModal
          isOpen={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          featureName={featureName}
          description={description}
        />
      </>
    );
  }

  return (
    <>
      <div className="relative rounded-2xl border border-dashed border-amber-300 bg-gradient-to-br from-amber-50/50 via-white to-amber-50/30 p-3.5 sm:p-5 overflow-hidden shadow-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-amber-800 font-bold text-xs sm:text-sm">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{featureName} (Locked in Free Trial)</span>
            </div>
            <p className="text-[11px] sm:text-xs text-amber-700/80 max-w-md leading-relaxed mx-auto sm:mx-0">
              {description || `Unlock ${featureName} and other growth capabilities by upgrading your subscription plan.`}
            </p>
          </div>

          <button
            onClick={() => setShowUpgradeModal(true)}
            className="shrink-0 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl text-xs shadow hover:shadow-md transition-all flex items-center gap-1.5"
          >
            <span>Upgrade Plan</span>
            <Lock className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        featureName={featureName}
        description={description}
      />
    </>
  );
};
