import React from 'react';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import { getRoleBadge, normalizeRole } from '../../../utils/rbac';

interface AccessDeniedScreenProps {
  userRole?: string;
  tabName: string;
  onNavigateDefault: () => void;
  t?: (key: string) => string;
}

export const AccessDeniedScreen: React.FC<AccessDeniedScreenProps> = ({
  userRole,
  tabName,
  onNavigateDefault,
  t,
}) => {
  const roleBadge = getRoleBadge(userRole);
  const normalized = normalizeRole(userRole);

  return (
    <div className="min-h-[500px] flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200/80 p-8 shadow-xl space-y-6">
        <div className="w-16 h-16 bg-rose-50 border border-rose-200 text-rose-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border bg-rose-50 text-rose-700 border-rose-200">
            <Lock className="w-3.5 h-3.5" />
            <span>{t?.('access_violation_403') || 'Access Control Violation (403)'}</span>
          </div>

          <h3 className="text-xl font-black text-slate-900">
            {t?.('insufficient_permissions') || 'Insufficient Permissions'}
          </h3>

          <p className="text-sm text-slate-500 leading-relaxed">
            {t?.('role_no_authorization_prefix') || 'Your current assigned role'}{' '}
            <span className={`font-bold px-2 py-0.5 rounded-md text-xs border ${roleBadge.badgeClass}`}>
              {roleBadge.label}
            </span>{' '}
            {t?.('role_no_authorization_mid') || 'does not have authorization to view or configure the'}{' '}
            <strong className="text-slate-800 capitalize font-bold">{tabName}</strong>
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-left space-y-2">
          <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
            {t?.('rbac_policy_enforcement') || 'RBAC Policy Enforcement'}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {roleBadge.description}. {t?.('rbac_elevation_hint') || 'If you need elevated clearance, please submit an access expansion request to your Store Administrator.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateDefault}
          className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm py-3 px-6 rounded-2xl transition cursor-pointer shadow-md active:scale-98"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t?.('return_authorized_dashboard') || 'Return to Authorized Dashboard'}</span>
        </button>
      </div>
    </div>
  );
};
