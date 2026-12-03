import React from 'react';
import { ChevronDown, ChevronUp, RefreshCw, Send } from 'lucide-react';
import { ContactInquiry } from '../../../types';
import { getStatusDisplay } from './customerInquiryHelpers';

interface CustomerInquiryThreadItemProps {
  inq: ContactInquiry;
  isExpanded: boolean;
  onToggleExpand: () => void;
  categoryLabels: Record<string, string>;
  replyDraft: string;
  onChangeReplyDraft: (val: string) => void;
  replySubmitting: boolean;
  onSendReply: () => void;
  tr: (key: string, fallback: string) => string;
}

export const CustomerInquiryThreadItem: React.FC<CustomerInquiryThreadItemProps> = ({
  inq,
  isExpanded,
  onToggleExpand,
  categoryLabels,
  replyDraft,
  onChangeReplyDraft,
  replySubmitting,
  onSendReply,
  tr
}) => {
  const statusMeta = getStatusDisplay(inq.status, tr);
  const StatusIcon = statusMeta.icon;
  const thread = Array.isArray(inq.messages) && inq.messages.length > 0
    ? inq.messages
    : [
        {
          id: `${inq.id}-init`,
          senderRole: 'Customer',
          senderName: inq.name,
          message: inq.message,
          createdAt: inq.createdAt
        },
        ...(inq.replyMessage
          ? [{
              id: `${inq.id}-rep`,
              senderRole: 'MerchantAdmin',
              senderName: inq.repliedBy || 'Store Support',
              message: inq.replyMessage,
              createdAt: inq.repliedAt || inq.updatedAt || inq.createdAt
            }]
          : [])
      ];

  return (
    <div className="bg-white dark:bg-slate-900">
      <button
        type="button"
        onClick={onToggleExpand}
        className="w-full p-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors border-0 bg-transparent cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
              {inq.id}
            </span>
            <span>·</span>
            <span>{inq.requestType === 'support' ? tr('support_ticket_badge', 'Support Ticket') : tr('inquiry_badge', 'Inquiry')}</span>
            <span>·</span>
            <span>{categoryLabels[inq.category || 'general'] || inq.category}</span>
            {inq.orderId && (
              <>
                <span>·</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">{tr('order_prefix', 'Order #')}{inq.orderId}</span>
              </>
            )}
            {inq.priority && inq.priority !== 'normal' && (
              <>
                <span>·</span>
                <span className={`font-semibold capitalize ${inq.priority === 'urgent' || inq.priority === 'high' ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                  {inq.priority} {tr('priority_suffix', 'priority')}
                </span>
              </>
            )}
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white break-words">
            {inq.subject}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
            {thread[thread.length - 1]?.message || inq.message}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0 self-start sm:self-center max-w-full">
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold whitespace-normal sm:whitespace-nowrap break-words max-w-full ${statusMeta.colorClass}`}>
            <StatusIcon className="w-3 h-3 shrink-0" />
            <span>{statusMeta.label}</span>
          </span>
          <span className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-normal sm:whitespace-nowrap">
            {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : ''}
          </span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-slate-950/30">
          <div className="space-y-2.5 pt-2">
            {thread.map((msg) => {
              const isCustomerMsg = msg.senderRole === 'Customer';
              return (
                <div
                  key={msg.id}
                  className={`p-3 rounded-xl text-xs ${
                    isCustomerMsg
                      ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
                      : 'bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1">
                    <span className={`font-bold break-words ${isCustomerMsg ? 'text-slate-800 dark:text-slate-200' : 'text-emerald-800 dark:text-emerald-300'}`}>
                      {isCustomerMsg ? tr('customer_tag', 'You') : `${msg.senderName || tr('store_team_tag', 'Store Support')} (${tr('store_team_tag', 'Store Team')})`}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
                    {msg.message}
                  </p>
                </div>
              );
            })}
          </div>

          {inq.status !== 'archived' && (
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => onChangeReplyDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    onSendReply();
                  }
                }}
                placeholder={tr('type_reply_placeholder', 'Write a follow-up message to Store Support...')}
                className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
              <button
                type="button"
                disabled={replySubmitting || !replyDraft.trim()}
                onClick={onSendReply}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-900 dark:bg-emerald-700 hover:bg-slate-800 dark:hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full disabled:opacity-50"
              >
                {replySubmitting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Send className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{tr('send_reply_btn', 'Send Reply')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
