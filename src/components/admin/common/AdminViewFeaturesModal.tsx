import React, { useEffect } from 'react';
import { X, Check, Lock, Layers } from 'lucide-react';
import { AdminViewMode } from '../../../types/configSubtypes';
import {
  ADMIN_VIEW_MODES,
  ADMIN_VIEW_MODE_DESCRIPTORS,
  ResolvedAdminWorkspaceState,
  isModeWithinCeiling
} from '../../../utils/adminViewMode';

interface AdminViewFeaturesModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceState: ResolvedAdminWorkspaceState;
  onSelectMode?: (mode: AdminViewMode) => void;
  isUpdating?: boolean;
}

export const AdminViewFeaturesModal: React.FC<AdminViewFeaturesModalProps> = ({
  isOpen,
  onClose,
  workspaceState,
  onSelectMode,
  isUpdating = false
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { activeMode, maxAllowedMode, isTrialExpired, isLockedBySuperAdmin } = workspaceState;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-view-features-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-5xl max-h-[90vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3
              id="admin-view-features-title"
              className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2"
            >
              <Layers className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Admin Dashboard Function Views — Feature Breakdown</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare core features in Basic View with additional capabilities unlocked in Moderate and Advance (Complete) Views. Subscription-level feature flags and limits apply independently and overwrite view access.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feature comparison"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer border-0 bg-transparent shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
          {ADMIN_VIEW_MODES.map((mode) => {
            const desc = ADMIN_VIEW_MODE_DESCRIPTORS[mode];
            const isActive = activeMode === mode;
            const isAllowed =
              isModeWithinCeiling(mode, maxAllowedMode) &&
              !(isTrialExpired && mode !== 'basic') &&
              !(isLockedBySuperAdmin && mode !== activeMode);

            return (
              <div
                key={mode}
                data-testid={`admin-view-feature-card-${mode}`}
                className={`rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-4 ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-50/35'
                    : isAllowed
                      ? 'border-slate-200 bg-white'
                      : 'border-slate-200 bg-slate-50/75 opacity-85'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{desc.label}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{desc.description}</p>
                    </div>
                    {isActive ? (
                      <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider shrink-0">
                        Active
                      </span>
                    ) : !isAllowed ? (
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : null}
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                      {desc.includedHeading}
                    </p>
                    <ul className="space-y-2">
                      {desc.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-xs text-slate-700 leading-snug">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {onSelectMode && (
                  <div className="pt-2 border-t border-slate-100">
                    {isActive ? (
                      <span className="block w-full text-center text-xs font-semibold text-emerald-800 py-2">
                        Currently Active View
                      </span>
                    ) : isAllowed ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => {
                          onSelectMode(mode);
                          onClose();
                        }}
                        className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer border-0"
                      >
                        Switch to {desc.shortLabel} View
                      </button>
                    ) : (
                      <span className="block w-full text-center text-[11px] text-slate-500 py-2">
                        {isTrialExpired
                          ? 'Locked — Free trial ended'
                          : isLockedBySuperAdmin
                            ? 'Locked by Super Admin'
                            : 'Restricted by Super Admin'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
