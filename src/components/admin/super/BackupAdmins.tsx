import React from 'react';
import { Users, Save, RefreshCw, Copy, Check, CheckCircle2, X } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { BackupAdminsTable } from './backup/BackupAdminsTable';
import { useBackupAdminsState, generateSecureTempPassword } from './backup/useBackupAdminsState';

interface BackupAdminsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (msg: string, status: 'success' | 'error' | 'sync') => void;
}

export default function BackupAdmins({ db, onSaveDb, triggerStatus }: BackupAdminsProps) {
  const {
    syncingBackupToCentral,
    backupName,
    setBackupName,
    backupEmail,
    setBackupEmail,
    backupRole,
    setBackupRole,
    backupNode,
    setBackupNode,
    tempPasswordInput,
    setTempPasswordInput,
    editingBackupId,
    setEditingBackupId,
    isSaving,
    issuedCredential,
    setIssuedCredential,
    copiedCred,
    setCopiedCred,
    handleSyncBackupRegistry,
    handleSaveBackupProfile,
    handleToggleBackupActive,
    handleResetBackupPassword
  } = useBackupAdminsState(db, onSaveDb, triggerStatus);

  return (
    <div className="space-y-6">
      {issuedCredential && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
          <div className="space-y-1">
            <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              One-Time Temporary Password for {issuedCredential.name} ({issuedCredential.email})
            </p>
            <p className="text-[11px] text-emerald-800">
              First-login mandatory password update is enforced. Store or copy this password now.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <code className="px-3 py-1.5 bg-white border border-emerald-300 rounded-lg font-mono text-xs font-bold text-slate-900 break-all">
              {issuedCredential.password}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(issuedCredential.password);
                setCopiedCred(true);
                setTimeout(() => setCopiedCred(false), 2000);
              }}
              className="px-3 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 flex items-center gap-1 cursor-pointer"
            >
              {copiedCred ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCred ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => setIssuedCredential(null)}
              aria-label="Dismiss credential alert"
              className="p-1.5 text-emerald-700 hover:text-emerald-900 bg-transparent border-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-6">
        <div className="text-left border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" /> Administrative Backup Profile Management
            </h4>
            <p className="text-xs text-slate-500">
              Provision, update, and reset emergency administrative IAM accounts with mandatory first-login password rotation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={syncingBackupToCentral}
              onClick={handleSyncBackupRegistry}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingBackupToCentral ? 'animate-spin' : ''}`} />
              {syncingBackupToCentral ? 'Syncing Central...' : 'Sync Central Registry'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left side: Create/Edit Form */}
          <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl space-y-4 text-left">
            <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b pb-2">
              {editingBackupId ? 'Edit Backup Profile' : 'Provision Backup Admin'}
            </h5>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Full Name</label>
                <input
                  type="text"
                  value={backupName}
                  onChange={(e) => setBackupName(e.target.value)}
                  placeholder="e.g. Priyantha Silva"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Email / Username</label>
                <input
                  type="email"
                  value={backupEmail}
                  onChange={(e) => setBackupEmail(e.target.value)}
                  placeholder="e.g. priyantha@ceylonorganics.com"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Backup Role</label>
                  <select
                    value={backupRole}
                    onChange={(e) => setBackupRole(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                  >
                    <option value="admin">Merchant Admin</option>
                    <option value="manager">Manager (Staff)</option>
                    <option value="staff">Staff Operator</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Reside Node</label>
                  <select
                    value={backupNode}
                    onChange={(e) => setBackupNode(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-600 focus:outline-none"
                  >
                    <option value="Central-01 Primary">Central-01</option>
                    <option value="backup-SL-02">backup-SL-02</option>
                    <option value="Secondary AP-South">AP-South-03</option>
                  </select>
                </div>
              </div>

              {!editingBackupId && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label className="block text-[10px] font-bold text-slate-500">Initial Temporary Password</label>
                    <button
                      type="button"
                      onClick={() => setTempPasswordInput(generateSecureTempPassword())}
                      className="text-[10px] text-indigo-600 font-bold bg-transparent border-0 cursor-pointer"
                    >
                      Regenerate
                    </button>
                  </div>
                  <input
                    type="text"
                    value={tempPasswordInput}
                    onChange={(e) => setTempPasswordInput(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:ring-1 focus:ring-indigo-600 focus:outline-none font-bold"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Must be changed by user upon first sign-in.</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                {editingBackupId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBackupId(null);
                      setBackupName('');
                      setBackupEmail('');
                      setBackupRole('admin');
                    }}
                    className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold py-2 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveBackupProfile}
                  className="flex-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 shadow-xs border-0"
                >
                  <Save className="w-3.5 h-3.5" /> {isSaving ? 'Saving...' : editingBackupId ? 'Update Profile' : 'Provision Admin'}
                </button>
              </div>
            </div>
          </div>

          <BackupAdminsTable
            staff={db.staff || []}
            onResetPassword={handleResetBackupPassword}
            onEdit={(member) => {
              setEditingBackupId(member.id);
              setBackupName(member.name);
              setBackupEmail(member.email);
              setBackupRole((member.role as any) || 'admin');
            }}
            onToggleActive={handleToggleBackupActive}
          />
        </div>
      </div>
    </div>
  );
}
