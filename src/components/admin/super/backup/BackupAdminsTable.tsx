import React from 'react';
import { HelpCircle, Key } from 'lucide-react';
import { Staff } from '../../../../types';

interface BackupAdminsTableProps {
  staff: Staff[];
  onResetPassword: (member: Staff) => void;
  onEdit: (member: Staff) => void;
  onToggleActive: (member: Staff) => void;
}

export const BackupAdminsTable: React.FC<BackupAdminsTableProps> = ({
  staff,
  onResetPassword,
  onEdit,
  onToggleActive
}) => (
  <div className="lg:col-span-2 space-y-4 text-left">
    <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl">
      <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-3">
        Active Administrative Backup Registers
      </h5>

      {/* Mobile Stacked Card List */}
      <div className="md:hidden space-y-2.5">
        {(!staff || staff.length === 0) ? (
          <div className="py-4 text-center text-slate-400 italic font-medium text-xs">
            No backup registers configured. Use the form to provision first emergency profile.
          </div>
        ) : (
          staff.map(member => (
            <div key={member.id} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-800 break-words">{member.name}</p>
                  <p className="text-[11px] text-slate-500 font-semibold break-words">{member.email}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 ${
                  member.role === 'admin' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                  member.role === 'manager' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                  'bg-slate-100 text-slate-600'
                }`}>
                  {member.role}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1 font-bold ${member.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                  <span className={`w-2 h-2 rounded-full ${member.active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                  {member.active ? 'Active' : 'Disabled'}
                </span>
                <div className="flex flex-wrap items-center gap-3 font-bold">
                  <button
                    type="button"
                    onClick={() => onResetPassword(member)}
                    className="text-amber-700 hover:text-amber-900 font-bold text-[11px] cursor-pointer inline-flex items-center gap-1 bg-transparent border-0 p-0"
                  >
                    <Key className="w-3 h-3" /> Reset Password
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(member)}
                    className="text-indigo-600 hover:text-indigo-800 font-bold text-[11px] cursor-pointer bg-transparent border-0 p-0"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleActive(member)}
                    className={`${member.active ? 'text-amber-600 hover:text-amber-800' : 'text-emerald-600 hover:text-emerald-800'} font-bold text-[11px] cursor-pointer bg-transparent border-0 p-0`}
                  >
                    {member.active ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[580px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="pb-2">Name / Email</th>
              <th className="pb-2">Fallback Role</th>
              <th className="pb-2">Local Status</th>
              <th className="pb-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {(!staff || staff.length === 0) ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-slate-400 italic font-medium">
                  No backup registers configured. Use the form to provision first emergency profile.
                </td>
              </tr>
            ) : (
              staff.map(member => (
                <tr key={member.id} className="hover:bg-slate-100/50 transition">
                  <td className="py-2.5">
                    <p className="font-bold text-slate-800 break-words">{member.name}</p>
                    <p className="text-[10px] text-slate-400 font-semibold break-words">{member.email}</p>
                  </td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      member.role === 'admin' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                      member.role === 'manager' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span className={`inline-flex items-center gap-1 font-bold ${member.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                      <span className={`w-2 h-2 rounded-full ${member.active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                      {member.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-bold">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onResetPassword(member)}
                      className="text-amber-700 hover:text-amber-900 font-bold text-[10px] cursor-pointer inline-flex items-center gap-0.5 bg-transparent border-0"
                    >
                      <Key className="w-3 h-3" /> Reset Password
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(member)}
                      className="text-indigo-600 hover:text-indigo-800 font-bold text-[10px] cursor-pointer bg-transparent border-0"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleActive(member)}
                      className={`${member.active ? 'text-amber-600 hover:text-amber-800' : 'text-emerald-600 hover:text-emerald-800'} font-bold text-[10px] cursor-pointer bg-transparent border-0`}
                    >
                      {member.active ? 'Disable' : 'Enable'}
                    </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>

    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 leading-normal flex gap-2">
      <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
      <div>
        <p className="font-bold text-slate-800">Authoritative IAM Synchronization</p>
        <p className="text-[10px] text-amber-700 mt-0.5 leading-normal">
          Backup credentials are created and reset via the authoritative IAM API with mandatory first-login password rotation enabled.
        </p>
      </div>
    </div>
  </div>
);
