import React from 'react';
import { Lock, Layers } from 'lucide-react';
import { AdminViewMode } from '../../../types/configSubtypes';
import {
  ADMIN_VIEW_MODES,
  ADMIN_VIEW_MODE_DESCRIPTORS,
  ResolvedAdminWorkspaceState,
  isModeWithinCeiling
} from '../../../utils/adminViewMode';

interface AdminViewModeSwitcherProps {
  workspaceState: ResolvedAdminWorkspaceState;
  onSelectMode: (mode: AdminViewMode) => void;
  disabled?: boolean;
  isUpdating?: boolean;
  compact?: boolean;
}

export const AdminViewModeSwitcher: React.FC<AdminViewModeSwitcherProps> = ({
  workspaceState,
  onSelectMode,
  disabled = false,
  isUpdating = false,
  compact = false
}) => {
  const { activeMode, maxAllowedMode, isLockedBySuperAdmin, isTrialExpired } = workspaceState;

  return (
    <div
      role="group"
      aria-label="Admin workspace function view mode"
      className={`inline-flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/90 ${
        compact ? 'h-8' : 'h-9'
      }`}
    >
      {ADMIN_VIEW_MODES.map((mode) => {
        const descriptor = ADMIN_VIEW_MODE_DESCRIPTORS[mode];
        const isActive = activeMode === mode;
        const withinCeiling = isModeWithinCeiling(mode, maxAllowedMode);
        const lockedForMerchant =
          !withinCeiling ||
          (isTrialExpired && mode !== 'basic') ||
          (isLockedBySuperAdmin && mode !== activeMode);
        const isBtnDisabled = disabled || isUpdating || lockedForMerchant;

        let tooltip = descriptor.description;
        if (isTrialExpired && mode !== 'basic') {
          tooltip = 'Free trial expired without commitment extension. Contact Super Admin to unlock.';
        } else if (isLockedBySuperAdmin && mode !== activeMode) {
          tooltip = 'Workspace view mode is currently locked by Super Admin.';
        } else if (!withinCeiling) {
          tooltip = `Restricted by Platform Super Admin (max permitted: ${ADMIN_VIEW_MODE_DESCRIPTORS[maxAllowedMode].shortLabel} View).`;
        }

        return (
          <button
            key={mode}
            type="button"
            disabled={isBtnDisabled}
            aria-pressed={isActive}
            data-testid={`admin-view-mode-${mode}`}
            title={tooltip}
            onClick={() => {
              if (!isBtnDisabled && mode !== activeMode) {
                onSelectMode(mode);
              }
            }}
            className={`${
              compact ? 'h-6.5 px-2 sm:px-2.5 text-[11px]' : 'h-7.5 px-2.5 sm:px-3 text-xs'
            } rounded-lg font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap border-0 ${
              isActive
                ? 'bg-white text-slate-900 shadow-3xs cursor-default'
                : isBtnDisabled
                  ? 'bg-transparent text-slate-400 cursor-not-allowed opacity-75'
                  : 'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-white/60 cursor-pointer'
            }`}
          >
            {isActive && <Layers className="w-3 h-3 text-emerald-600 shrink-0" />}
            <span>{descriptor.shortLabel}</span>
            {lockedForMerchant && !isActive && (
              <Lock className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
};
