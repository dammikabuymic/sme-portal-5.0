import React from 'react';
import { UserPlus, Edit3, RefreshCw, Layers } from 'lucide-react';
import { AdminViewMode } from '../../../../types/configSubtypes';

interface AdminUserModalProps {
  isOpen: boolean;
  isEditing: boolean;
  formName: string;
  setFormName: (val: string) => void;
  formEmail: string;
  setFormEmail: (val: string) => void;
  formTenantId: string;
  setFormTenantId: (val: string) => void;
  formPassword: string;
  setFormPassword: (val: string) => void;
  formMustChange: boolean;
  setFormMustChange: (val: boolean) => void;
  formActive: boolean;
  setFormActive: (val: boolean) => void;
  formMaxViewMode?: AdminViewMode;
  setFormMaxViewMode?: (val: AdminViewMode) => void;
  formViewLocked?: boolean;
  setFormViewLocked?: (val: boolean) => void;
  generateSecurePassword: () => string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const AdminUserModal: React.FC<AdminUserModalProps> = ({
  isOpen,
  isEditing,
  formName,
  setFormName,
  formEmail,
  setFormEmail,
  formTenantId,
  setFormTenantId,
  formPassword,
  setFormPassword,
  formMustChange,
  setFormMustChange,
  formActive,
  setFormActive,
  formMaxViewMode = 'complete',
  setFormMaxViewMode,
  formViewLocked = false,
  setFormViewLocked,
  generateSecurePassword,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-scale-up">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            {isEditing ? <Edit3 className="w-4 h-4 text-indigo-600" /> : <UserPlus className="w-4 h-4 text-emerald-600" />}
            {isEditing ? 'Edit Store Admin Profile' : 'Provision New Store Admin'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer border-0 bg-transparent"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Full Legal Name / Branch Manager
            </label>
            <input
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. Kasun Wickramasinghe (Kandy Branch)"
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Administrator Email
            </label>
            <input
              type="email"
              required
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              placeholder="e.g. admin.galle@ceylonorganics.lk"
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Assigned Merchant Tenant ID
            </label>
            <input
              type="text"
              required
              value={formTenantId}
              onChange={(e) => setFormTenantId(e.target.value)}
              placeholder="e.g. default-tenant, tenant-galle, tenant-kandy"
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-mono"
            />
          </div>

          {!isEditing && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">
                  Initial Temporary Password
                </label>
                <button
                  type="button"
                  onClick={() => setFormPassword(generateSecurePassword())}
                  className="text-[11px] text-indigo-600 hover:text-indigo-700 font-bold cursor-pointer border-0 bg-transparent flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Regenerate
                </button>
              </div>
              <input
                type="text"
                required
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 font-mono text-slate-800 font-bold"
              />
            </div>
          )}

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={!isEditing ? true : formMustChange}
                disabled={!isEditing}
                onChange={(e) => setFormMustChange(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span>Require password change on first login (Enforced for security)</span>
            </label>

            {isEditing && (
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Account Active (Uncheck to suspend login access)</span>
              </label>
            )}
          </div>

          {setFormMaxViewMode && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-700" />
                Admin Dashboard View Access (Tenant Policy)
              </label>
              <select
                value={formMaxViewMode}
                onChange={(e) => setFormMaxViewMode(e.target.value as AdminViewMode)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="complete">Unrestricted — Basic, Moderate &amp; Advance Views</option>
                <option value="moderate">Restrict Advance — Basic &amp; Moderate Views Only</option>
                <option value="basic">Restrict Moderate &amp; Advance — Basic View Only</option>
              </select>
              {setFormViewLocked && (
                <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formViewLocked}
                    onChange={(e) => setFormViewLocked(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Lock workspace view switching for this tenant</span>
                </label>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer border-0 shadow-xs"
            >
              {isEditing ? 'Save Changes' : 'Provision Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
