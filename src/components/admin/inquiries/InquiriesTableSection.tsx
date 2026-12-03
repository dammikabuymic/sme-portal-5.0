import React from 'react';
import {
  MessageSquare,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Mail,
  Phone,
  Eye
} from 'lucide-react';
import { ContactInquiry } from '../../../types';

function getStatusBadge(status: ContactInquiry['status'], tr: (key: string, fallback: string) => string) {
  switch (status) {
    case 'unread':
      return {
        label: tr('inq_status_unread', 'Unread'),
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: AlertCircle
      };
    case 'in_progress':
      return {
        label: tr('inq_status_in_progress', 'In Progress'),
        cls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        icon: Clock
      };
    case 'replied':
      return {
        label: tr('inq_status_replied', 'Replied'),
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        icon: CheckCircle2
      };
    case 'archived':
      return {
        label: tr('inq_status_archived', 'Archived'),
        cls: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: CheckCircle2
      };
    default:
      return {
        label: tr('inq_status_read', 'Read'),
        cls: 'bg-sky-50 text-sky-800 border-sky-200',
        icon: Clock
      };
  }
}

export const InquiriesKpiStrip: React.FC<{
  counts: { total: number; unread: number; inProgress: number; replied: number };
  tr: (key: string, fallback: string) => string;
}> = ({ counts, tr }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
    <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
      <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">{tr('total_tickets', 'Total Tickets')}</span>
      <span className="text-lg sm:text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1 block">{counts.total}</span>
    </div>
    <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
      <span className="text-[10px] sm:text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">{tr('inq_status_unread_new', 'Unread / New')}</span>
      <span className="text-lg sm:text-2xl font-bold text-amber-700 font-mono tabular-nums mt-1 block">{counts.unread}</span>
    </div>
    <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
      <span className="text-[10px] sm:text-[11px] font-semibold text-indigo-700 uppercase tracking-wider block">{tr('inq_status_in_progress', 'In Progress')}</span>
      <span className="text-lg sm:text-2xl font-bold text-indigo-700 font-mono tabular-nums mt-1 block">{counts.inProgress}</span>
    </div>
    <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
      <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">{tr('inq_status_replied', 'Replied')}</span>
      <span className="text-lg sm:text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1 block">{counts.replied}</span>
    </div>
  </div>
);

interface InquiriesTableSectionProps {
  inquiries: ContactInquiry[];
  filteredInquiries: ContactInquiry[];
  isLoading: boolean;
  searchQuery: string;
  statusFilter: string;
  typeFilter: string;
  priorityFilter: string;
  onOpenDetail: (inquiry: ContactInquiry) => void;
  tr: (key: string, fallback: string) => string;
}

export const InquiriesTableSection: React.FC<InquiriesTableSectionProps> = ({
  inquiries,
  filteredInquiries,
  isLoading,
  searchQuery,
  statusFilter,
  typeFilter,
  priorityFilter,
  onOpenDetail,
  tr
}) => {
  const getPriorityLabel = (p?: string) => {
    if (p === 'urgent') return tr('priority_urgent', 'Urgent');
    if (p === 'high') return tr('priority_high', 'High');
    if (p === 'low') return tr('priority_low', 'Low');
    return tr('priority_normal', 'Normal');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {isLoading && inquiries.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <RefreshCw className="w-7 h-7 text-emerald-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-500">{tr('loading_inquiries', 'Loading customer inquiries...')}</p>
        </div>
      ) : filteredInquiries.length === 0 ? (
        <div className="p-12 text-center">
          <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-slate-700">{tr('no_inquiries_found', 'No Inquiries Found')}</h4>
          <p className="text-xs text-slate-400 mt-1">
            {searchQuery || statusFilter !== 'all' || typeFilter !== 'all' || priorityFilter !== 'all'
              ? tr('adjust_filters_hint', 'Try adjusting your search query or filters.')
              : tr('no_inquiries_empty_hint', 'Customer inquiries and support requests submitted via the storefront or customer dashboard will appear here.')}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Stacked Ticket Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {filteredInquiries.map((inq) => {
              const isUnread = inq.status === 'unread';
              const statusMeta = getStatusBadge(inq.status, tr);
              const StatusIcon = statusMeta.icon;
              const threadCount = Array.isArray(inq.messages) ? inq.messages.length : 1;
              return (
                <div
                  key={inq.id}
                  className={`p-4 space-y-3 transition-colors ${isUnread ? 'bg-amber-50/30' : ''}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-800 block">{inq.id}</span>
                      <span className="text-[11px] text-slate-400 block font-mono tabular-nums">
                        {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : 'N/A'}
                        {' · '}
                        {inq.createdAt ? new Date(inq.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold ${statusMeta.cls}`}>
                      <StatusIcon className="w-3 h-3 shrink-0" />
                      <span>{statusMeta.label}</span>
                    </span>
                  </div>

                  <div className="bg-slate-50/80 rounded-xl p-3 border border-slate-100 space-y-1">
                    <p className={`text-xs ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                      {inq.name}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1.5 min-w-0">
                      <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="break-words min-w-0">{inq.email}</span>
                    </p>
                    {inq.phone && (
                      <p className="text-[11px] text-slate-400 flex items-center gap-1.5 font-mono tabular-nums">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{inq.phone}</span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                      <span className="font-medium capitalize">
                        {inq.requestType === 'support' ? tr('support_ticket_badge', 'Support Ticket') : tr('inquiry_badge', 'Inquiry')}
                      </span>
                      <span>·</span>
                      <span className="capitalize">{inq.category || 'general'}</span>
                      {inq.priority && inq.priority !== 'normal' && (
                        <>
                          <span>·</span>
                          <span className={`font-semibold capitalize ${inq.priority === 'urgent' || inq.priority === 'high' ? 'text-rose-600' : ''}`}>
                            {getPriorityLabel(inq.priority)}
                          </span>
                        </>
                      )}
                      {inq.orderId && (
                        <>
                          <span>·</span>
                          <span className="font-mono text-slate-700">{inq.orderId}</span>
                        </>
                      )}
                      <span>·</span>
                      <span className="tabular-nums">{threadCount} {threadCount === 1 ? tr('msg_singular', 'msg') : tr('msgs_plural', 'msgs')}</span>
                    </div>
                    <p className={`text-xs ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                      {inq.subject || tr('general_inquiry_default', 'General Inquiry')}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed break-words">
                      {inq.message}
                    </p>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(inq)}
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-xs transition cursor-pointer border-0 inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{tr('respond_btn', 'Respond')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500 tracking-wider">
                  <th className="py-3 px-4">{tr('inq_col_ticket_date', 'Ticket & Date')}</th>
                  <th className="py-3 px-4">{tr('rma_col_customer', 'Customer')}</th>
                  <th className="py-3 px-4">{tr('inq_col_subject_msg', 'Subject & Latest Message')}</th>
                  <th className="py-3 px-4">{tr('rma_col_status', 'Status')}</th>
                  <th className="py-3 px-4 text-right">{tr('rma_col_actions', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInquiries.map((inq) => {
                  const isUnread = inq.status === 'unread';
                  const statusMeta = getStatusBadge(inq.status, tr);
                  const StatusIcon = statusMeta.icon;
                  const threadCount = Array.isArray(inq.messages) ? inq.messages.length : 1;
                  return (
                    <tr
                      key={inq.id}
                      className={`hover:bg-slate-50/90 transition-colors ${isUnread ? 'bg-amber-50/30' : ''}`}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 font-mono text-[11px] tabular-nums">
                        <span className="font-semibold text-slate-800 block">{inq.id}</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : 'N/A'}
                          {' · '}
                          {inq.createdAt ? new Date(inq.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 min-w-[170px]">
                        <p className={`text-xs ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                          {inq.name}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="break-words">{inq.email}</span>
                        </p>
                        {inq.phone && (
                          <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 font-mono tabular-nums">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{inq.phone}</span>
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-md">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 mb-0.5">
                          <span className="font-medium capitalize">
                            {inq.requestType === 'support' ? tr('support_ticket_badge', 'Support Ticket') : tr('inquiry_badge', 'Inquiry')}
                          </span>
                          <span>·</span>
                          <span className="capitalize">{inq.category || 'general'}</span>
                          {inq.priority && inq.priority !== 'normal' && (
                            <>
                              <span>·</span>
                              <span className={`font-semibold capitalize ${inq.priority === 'urgent' || inq.priority === 'high' ? 'text-rose-600' : ''}`}>
                                {getPriorityLabel(inq.priority)}
                              </span>
                            </>
                          )}
                          {inq.orderId && (
                            <>
                              <span>·</span>
                              <span className="font-mono text-slate-700">{inq.orderId}</span>
                            </>
                          )}
                          <span>·</span>
                          <span className="tabular-nums">{threadCount} {threadCount === 1 ? tr('msg_singular', 'msg') : tr('msgs_plural', 'msgs')}</span>
                        </div>
                        <p className={`text-xs ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                          {inq.subject || tr('general_inquiry_default', 'General Inquiry')}
                        </p>
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                          {inq.message}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold ${statusMeta.cls}`}>
                          <StatusIcon className="w-3 h-3 shrink-0" />
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(inq)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-xs transition cursor-pointer border-0 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{tr('respond_btn', 'Respond')}</span>
                        </button>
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
};
