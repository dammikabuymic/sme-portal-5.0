import React from 'react';
import { Loader2, Lock, Send, SlidersHorizontal } from 'lucide-react';
import { CentralVendorSummary } from '../central/components/CentralVendorsSection';

interface MerchantInviteDirectoryTableProps {
  vendors: CentralVendorSummary[];
  loading: boolean;
  ttlDays: number;
  setTtlDays: (val: number) => void;
  busyTenantId: string | null;
  onGenerateUrl: (vendor: CentralVendorSummary) => void;
  onOpenOnboardingMaintenance?: (tenantId?: string) => void;
}

export const MerchantInviteDirectoryTable: React.FC<MerchantInviteDirectoryTableProps> = ({
  vendors,
  loading,
  ttlDays,
  setTtlDays,
  busyTenantId,
  onGenerateUrl,
  onOpenOnboardingMaintenance
}) => (
  <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h4 className="text-sm font-bold text-slate-900">Vendor Onboarding Status &amp; URL Generator</h4>
        <p className="text-xs text-slate-500">
          Issue or rotate onboarding URLs for pending stores. Completed stores disable MerchantAdmin onboarding access automatically.
        </p>
      </div>
      <div className="flex items-center gap-2 text-xs">
        <label htmlFor="invite-ttl-select" className="font-semibold text-slate-600">Link Expiry:</label>
        <select
          id="invite-ttl-select"
          value={ttlDays}
          onChange={(e) => setTtlDays(Number(e.target.value))}
          className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 font-semibold"
        >
          <option value={3}>3 Days</option>
          <option value={7}>7 Days</option>
          <option value={14}>14 Days</option>
          <option value={30}>30 Days</option>
        </select>
      </div>
    </div>

    {loading ? (
      <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading vendor onboarding directory...</span>
      </div>
    ) : vendors.length === 0 ? (
      <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-2xl">
        No vendor tenants provisioned yet. Use the form above to register a merchant and generate an onboarding URL.
      </div>
    ) : (
      <>
        {/* Mobile Stacked Card List */}
        <div className="md:hidden space-y-3">
          {vendors.map((v) => {
            const isCompleted = v.onboardingStatus === 'COMPLETED';
            const isBusy = busyTenantId === v.id;
            return (
              <div key={v.id} className="p-4 border border-slate-200 rounded-2xl bg-slate-50/40 space-y-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-200/70">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900 break-words">{v.name}</div>
                    <div className="text-slate-500 font-mono text-[11px] break-words">
                      {v.id}{v.domain ? ` · ${v.domain}` : ''}
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {v.onboardingStatus}
                  </span>
                </div>

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">Admin Username</span>
                    <span className="font-mono text-slate-800 break-words">
                      {v.adminEmail || <span className="text-slate-400 italic">Not assigned</span>}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">Invitation Access</span>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                        <Lock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Disabled for Admin</span>
                      </span>
                    ) : v.invitationActive ? (
                      <span className="text-emerald-700 font-semibold">
                        Active {v.invitationExpiresAt ? `(until ${new Date(v.invitationExpiresAt).toLocaleDateString()})` : ''}
                      </span>
                    ) : (
                      <span className="text-slate-400">Not issued yet</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200/70">
                  {!isCompleted && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onGenerateUrl(v)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <Send className="w-3.5 h-3.5 shrink-0" />}
                      <span>{v.invitationActive ? 'Regenerate URL' : 'Generate URL'}</span>
                    </button>
                  )}
                  {onOpenOnboardingMaintenance && (
                    <button
                      type="button"
                      onClick={() => onOpenOnboardingMaintenance(v.id)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                      <span>Maintenance</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full min-w-[740px] text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Store &amp; Tenant ID</th>
                <th className="py-3 px-4 font-semibold">Predefined Admin Username</th>
                <th className="py-3 px-4 font-semibold">Onboarding Status</th>
                <th className="py-3 px-4 font-semibold">Invitation Access</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vendors.map((v) => {
                const isCompleted = v.onboardingStatus === 'COMPLETED';
                const isBusy = busyTenantId === v.id;
                return (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{v.name}</div>
                      <div className="text-slate-500 font-mono text-[11px]">
                        {v.id}{v.domain ? ` · ${v.domain}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-800">
                      {v.adminEmail || <span className="text-slate-400 italic">Not assigned</span>}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        isCompleted
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {v.onboardingStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                          <Lock className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Disabled for Admin</span>
                        </span>
                      ) : v.invitationActive ? (
                        <span className="text-emerald-700 font-semibold">
                          Active {v.invitationExpiresAt ? `(until ${new Date(v.invitationExpiresAt).toLocaleDateString()})` : ''}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not issued yet</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {!isCompleted && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onGenerateUrl(v)}
                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap text-left cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : <Send className="w-3.5 h-3.5 shrink-0" />}
                            <span>{v.invitationActive ? 'Regenerate URL' : 'Generate URL'}</span>
                          </button>
                        )}
                        {onOpenOnboardingMaintenance && (
                          <button
                            type="button"
                            onClick={() => onOpenOnboardingMaintenance(v.id)}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap text-left cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                            <span>Maintenance</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    )}
  </div>
);
