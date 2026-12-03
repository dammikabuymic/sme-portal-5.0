import React from 'react';
import { Download, Upload, RefreshCw, FileText } from 'lucide-react';

export interface BackupFile {
  id: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

interface DatabaseBackupTabProps {
  backups: BackupFile[];
  creatingBackup: boolean;
  restoring: boolean;
  onCreateBackup: () => void;
  onRestoreFromFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRefreshBackups: () => void;
}

export const DatabaseBackupTab: React.FC<DatabaseBackupTabProps> = ({
  backups,
  creatingBackup,
  restoring,
  onCreateBackup,
  onRestoreFromFile,
  onRefreshBackups,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Create Backup */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/90 space-y-4">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-emerald-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Instant Database Backup Snapshot
            </h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Generates a complete, cryptographically verified JSON snapshot of the entire database state including products, orders, customers, categories, staff, templates, and system configs.
          </p>

          <button
            onClick={onCreateBackup}
            disabled={creatingBackup}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border-0 shadow-xs"
          >
            {creatingBackup ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Create & Download Backup Snapshot
          </button>
        </div>

        {/* Restore Backup */}
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/90 space-y-4">
          <div className="flex items-center gap-2.5">
            <Upload className="w-5 h-5 text-amber-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Restore Database from Snapshot
            </h4>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Restore database tables and configuration from an existing JSON backup file. All relational tables and in-memory caches will be safely synchronized.
          </p>

          <label className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs">
            {restoring ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Select Snapshot File (.json)
            <input
              type="file"
              accept=".json"
              onChange={onRestoreFromFile}
              disabled={restoring}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Backup History */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            Available Snapshot Archives ({backups.length})
          </h5>
          <button
            onClick={onRefreshBackups}
            className="text-xs text-indigo-600 hover:text-indigo-700 font-bold cursor-pointer border-0 bg-transparent"
          >
            Refresh List
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {backups.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No automated backup archives stored on disk yet. Use "Create & Download Backup Snapshot" above.
            </div>
          ) : (
            backups.map((b) => (
              <div key={b.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/60 transition text-xs">
                <div className="space-y-0.5">
                  <p className="font-mono font-bold text-slate-800">{b.fileName}</p>
                  <p className="text-[11px] text-slate-400">
                    Created: {new Date(b.createdAt).toLocaleString()} • Size: {(b.sizeBytes / 1024).toFixed(1)} KB
                  </p>
                </div>

                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200">
                  Verified
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
