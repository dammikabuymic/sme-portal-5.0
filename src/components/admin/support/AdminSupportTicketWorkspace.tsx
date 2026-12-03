import React from 'react';
import { RefreshCw, Send, CheckCircle2, RotateCcw } from 'lucide-react';
import { AdminSupportTicket } from '../../../types';
import { getTicketStatusMeta, getSupportPriorityLabel } from './adminSupportHelpers';

interface AdminSupportTicketWorkspaceProps {
  filteredTickets: AdminSupportTicket[];
  selectedId: string | null;
  setSelectedId: (id: string) => void;
  selectedTicket: AdminSupportTicket | null;
  isUpdatingStatus: boolean;
  replyText: string;
  setReplyText: (val: string) => void;
  isReplying: boolean;
  getCategoryLabel: (val?: string) => string;
  onToggleCloseStatus: (nextStatus: 'open' | 'closed') => void;
  onSendReply: (e: React.FormEvent) => void;
  tr: (key: string, fallback: string) => string;
}

export const AdminSupportTicketWorkspace: React.FC<AdminSupportTicketWorkspaceProps> = ({
  filteredTickets,
  selectedId,
  setSelectedId,
  selectedTicket,
  isUpdatingStatus,
  replyText,
  setReplyText,
  isReplying,
  getCategoryLabel,
  onToggleCloseStatus,
  onSendReply,
  tr
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    {/* Left Ticket List */}
    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
      {filteredTickets.map((tkt) => {
        const isSelected = tkt.id === selectedId;
        const statusMeta = getTicketStatusMeta(tkt.status, tr);
        const StatusIcon = statusMeta.icon;
        return (
          <button
            key={tkt.id}
            type="button"
            onClick={() => setSelectedId(tkt.id)}
            className={`w-full p-4 text-left transition-colors border-0 cursor-pointer block ${
              isSelected ? 'bg-indigo-50/60' : 'bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                {tkt.id}
              </span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-normal sm:whitespace-nowrap ${statusMeta.cls}`}>
                <StatusIcon className="w-3 h-3 shrink-0" />
                <span>{statusMeta.label}</span>
              </span>
            </div>
            <p className="text-xs font-bold text-slate-900 break-words">{tkt.subject}</p>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-1">
              <span>{getCategoryLabel(tkt.category)}</span>
              <span>·</span>
              <span className={`${tkt.priority === 'urgent' || tkt.priority === 'high' ? 'text-rose-600 font-semibold' : ''}`}>
                {getSupportPriorityLabel(tkt.priority, tr)}
              </span>
              <span>·</span>
              <span className="font-mono tabular-nums">
                {tkt.updatedAt ? new Date(tkt.updatedAt).toLocaleDateString() : ''}
              </span>
            </div>
          </button>
        );
      })}
    </div>

    {/* Right Ticket Detail & Thread */}
    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      {selectedTicket ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                <span className="font-mono font-semibold text-slate-700 tabular-nums">{selectedTicket.id}</span>
                <span>·</span>
                <span>{selectedTicket.requestType === 'inquiry' ? tr('platform_inquiry_opt', 'Platform Inquiry') : tr('support_ticket_badge', 'Support Ticket')}</span>
                <span>·</span>
                <span>{getCategoryLabel(selectedTicket.category)}</span>
                <span>·</span>
                <span className="font-semibold">{getSupportPriorityLabel(selectedTicket.priority, tr)} {tr('priority_suffix', 'priority')}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{selectedTicket.subject}</h3>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedTicket.status === 'closed' || selectedTicket.status === 'resolved' ? (
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => onToggleCloseStatus('open')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr('reopen_ticket_btn', 'Reopen Ticket')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => onToggleCloseStatus('closed')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{tr('mark_closed_btn', 'Mark Closed')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Thread */}
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {(selectedTicket.messages || []).map((msg) => {
              const isSuperAdmin = msg.senderRole === 'SuperAdmin';
              return (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-xl text-xs border ${
                    isSuperAdmin
                      ? 'bg-indigo-50/70 border-indigo-200 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1">
                    <span className={`font-bold ${isSuperAdmin ? 'text-indigo-800' : 'text-slate-900'}`}>
                      {isSuperAdmin ? `${msg.senderName || 'Platform Ops'} (${tr('platform_desk_tag', 'Platform Desk')})` : `${msg.senderName} (${tr('your_store_tag', 'Your Store')})`}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                </div>
              );
            })}
          </div>

          {/* Reply Box */}
          {selectedTicket.status !== 'closed' && (
            <form onSubmit={onSendReply} className="space-y-2.5 pt-3 border-t border-slate-100">
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={tr('reply_support_placeholder', 'Write a follow-up message to Platform Support...')}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isReplying || !replyText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap disabled:opacity-50"
                >
                  {isReplying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{isReplying ? tr('sending_btn', 'Sending...') : tr('send_reply_btn', 'Send Reply')}</span>
                </button>
              </div>
            </form>
          )}
        </>
      ) : (
        <div className="py-12 text-center text-xs text-slate-400">
          {tr('select_ticket_hint', 'Select a ticket on the left to inspect its conversation thread.')}
        </div>
      )}
    </div>
  </div>
);
