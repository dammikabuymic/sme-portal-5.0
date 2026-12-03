import React from 'react';
import { Key, CheckCircle2, Check, Copy, RefreshCw } from 'lucide-react';
import { AdminUser } from './adminProfileTypes';

interface AdminPasswordResetModalProps {
  resetModalUser: AdminUser | null;
  temporaryPasswordGenerated: string | null;
  copied: boolean;
  newPasswordInput: string;
  setNewPasswordInput: (val: string) => void;
  resetMustChange: boolean;
  setResetMustChange: (val: boolean) => void;
  submittingReset: boolean;
  generateSecurePassword: () => string;
  onCopyPassword: () => void;
  onExecuteReset: () => void;
  onClose: () => void;
}

export const AdminPasswordResetModal: React.FC<AdminPasswordResetModalProps> = ({
  resetModalUser,
  temporaryPasswordGenerated,
  copied,
  newPasswordInput,
  setNewPasswordInput,
  resetMustChange,
  setResetMustChange,
  submittingReset,
  generateSecurePassword,
  onCopyPassword,
  onExecuteReset,
  onClose
}) => {
  if (!resetModalUser) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pw-reset-modal-title"
      className="login-window-viewport fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md max-h-[88vh] flex flex-col overflow-hidden animate-scale-up">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <h3 id="admin-pw-reset-modal-title" className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Key className="w-4 h-4 text-amber-600" />
            Reset Password for {resetModalUser.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer border-0 bg-transparent"
          >
            ✕
          </button>
        </div>

        <div className="login-window-scroll flex-1 min-h-0 p-6 space-y-4">
          {temporaryPasswordGenerated ? (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Password Reset Successfully!
                </div>
                <p className="text-xs text-emerald-700">
                  Share this temporary password securely with the administrator. They will be prompted to change it on their next login.
                </p>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-100 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-800">
                <span>{temporaryPasswordGenerated}</span>
                <button
                  type="button"
                  onClick={onCopyPassword}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 font-sans font-bold text-xs rounded-lg border border-slate-300 transition flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer border-0"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Set a new password for <span className="font-bold text-slate-900">{resetModalUser.email}</span>. Any active login sessions will be invalidated.
              </p>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    New Generated Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewPasswordInput(generateSecurePassword())}
                    className="text-[11px] text-indigo-600 hover:text-indigo-700 font-bold cursor-pointer border-0 bg-transparent flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Regenerate
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 font-mono text-slate-800 font-bold"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={resetMustChange}
                  onChange={(e) => setResetMustChange(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Force password change immediately on next login</span>
              </label>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer bg-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onExecuteReset}
                  disabled={submittingReset}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition cursor-pointer border-0 shadow-xs disabled:opacity-50"
                >
                  {submittingReset ? 'Resetting...' : 'Confirm Password Reset'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
