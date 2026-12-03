import React from 'react';
import { Ban } from 'lucide-react';

interface NewsletterSubscribersTableProps {
  subscribers: any[];
  activeCount: number;
  unsubscribedCount: number;
  suppressedCount: number;
  onSuppressEmail: (email: string) => void;
}

export const NewsletterSubscribersTable: React.FC<NewsletterSubscribersTableProps> = ({
  subscribers,
  activeCount,
  unsubscribedCount,
  suppressedCount,
  onSuppressEmail
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <div className="bg-slate-100 px-3 py-1.5 rounded-xl font-semibold text-slate-700">
          Total Recorded: <strong className="text-slate-900 font-mono">{subscribers.length}</strong>
        </div>
        <div className="bg-emerald-50 px-3 py-1.5 rounded-xl font-semibold text-emerald-800 border border-emerald-200">
          Active Opt-In: <strong className="font-mono">{activeCount}</strong>
        </div>
        <div className="bg-slate-100 px-3 py-1.5 rounded-xl font-semibold text-slate-600">
          Unsubscribed: <strong className="font-mono">{unsubscribedCount}</strong>
        </div>
        <div className="bg-rose-50 px-3 py-1.5 rounded-xl font-semibold text-rose-800 border border-rose-200">
          Suppressed: <strong className="font-mono">{suppressedCount}</strong>
        </div>
      </div>

      {/* Mobile Stacked Card List */}
      <div className="md:hidden space-y-2.5">
        {subscribers.length === 0 ? (
          <div className="px-4 py-6 text-center text-slate-400 text-xs border border-slate-200 rounded-2xl">
            No subscribers recorded yet. Subscriptions via the storefront VIP banner will appear here.
          </div>
        ) : (
          subscribers.map((sub, i) => (
            <div key={sub.id || i} className="p-3.5 border border-slate-200 rounded-2xl bg-white space-y-2 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">Subscriber Email</span>
                  <span className="font-medium text-slate-900 break-words">{sub.email}</span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                  sub.status === 'active'
                    ? 'bg-emerald-100 text-emerald-800'
                    : sub.status === 'suppressed'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-100 text-slate-600'
                }`}>
                  {sub.status || 'active'}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-3 text-slate-600">
                  <span className="font-mono text-slate-500">
                    {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleDateString() : 'N/A'}
                  </span>
                  <span>{sub.consentGiven ? '✓ Explicit Consent' : '—'}</span>
                </div>
                {sub.status !== 'suppressed' && (
                  <button
                    type="button"
                    onClick={() => onSuppressEmail(sub.email)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 cursor-pointer"
                    title="Add to Suppression List"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Suppress</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[600px] text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="px-4 py-3">Subscriber Email</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date Subscribed</th>
              <th className="px-4 py-3">Consent</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subscribers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  No subscribers recorded yet. Subscriptions via the storefront VIP banner will appear here.
                </td>
              </tr>
            ) : (
              subscribers.map((sub, i) => (
                <tr key={sub.id || i} className="hover:bg-slate-50/60 transition">
                  <td className="px-4 py-2.5 font-medium text-slate-900 break-words">{sub.email}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      sub.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : sub.status === 'suppressed'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {sub.status || 'active'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-500 font-mono text-[11px]">
                    {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 text-[11px]">
                    {sub.consentGiven ? '✓ Explicit Consent' : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {sub.status !== 'suppressed' && (
                      <button
                        type="button"
                        onClick={() => onSuppressEmail(sub.email)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-transparent border-0 cursor-pointer p-0"
                        title="Add to Suppression List"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Suppress</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
