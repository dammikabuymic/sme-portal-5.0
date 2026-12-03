import React from 'react';
import { RefreshCw, Mail, Phone, X, Send, Check } from 'lucide-react';
import { StoreDatabase, ContactInquiry } from '../../../types';

interface InquiryDetailModalProps {
  db: StoreDatabase;
  selectedInquiry: ContactInquiry;
  modalStatus: ContactInquiry['status'];
  setModalStatus: (val: ContactInquiry['status']) => void;
  modalPriority: string;
  setModalPriority: (val: string) => void;
  replyText: string;
  setReplyText: (val: string) => void;
  adminNotesText: string;
  setAdminNotesText: (val: string) => void;
  isUpdating: boolean;
  onClose: () => void;
  onSaveChanges: () => void;
  t?: (key: string) => string;
}

export const InquiryDetailModal: React.FC<InquiryDetailModalProps> = ({
  db,
  selectedInquiry,
  modalStatus,
  setModalStatus,
  modalPriority,
  setModalPriority,
  replyText,
  setReplyText,
  adminNotesText,
  setAdminNotesText,
  isUpdating,
  onClose,
  onSaveChanges,
  t
}) => {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const storeTitle = db.config?.title
    ? (typeof db.config.title === 'string' ? db.config.title : (db.config.title.en || 'us'))
    : 'us';

  const threadMessages = Array.isArray(selectedInquiry.messages) && selectedInquiry.messages.length > 0
    ? selectedInquiry.messages
    : [
        {
          id: `${selectedInquiry.id}-initial`,
          senderRole: 'Customer',
          senderName: selectedInquiry.name,
          senderEmail: selectedInquiry.email,
          message: selectedInquiry.message,
          createdAt: selectedInquiry.createdAt
        },
        ...(selectedInquiry.replyMessage
          ? [{
              id: `${selectedInquiry.id}-legacy-reply`,
              senderRole: 'MerchantAdmin',
              senderName: selectedInquiry.repliedBy || 'Store Support',
              message: selectedInquiry.replyMessage,
              createdAt: selectedInquiry.repliedAt || selectedInquiry.updatedAt || selectedInquiry.createdAt
            }]
          : [])
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 font-sans text-left"
    >
      <div className="modal-container bg-white rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] overflow-y-auto shadow-2xl border border-slate-200 p-5 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
              <span className="font-mono font-semibold text-slate-700 tabular-nums">{selectedInquiry.id}</span>
              <span>·</span>
              <span className="capitalize">{selectedInquiry.requestType === 'support' ? tr('support_ticket_badge', 'Support Ticket') : tr('inquiry_badge', 'Inquiry')}</span>
              <span>·</span>
              <span className="capitalize">{selectedInquiry.category || 'general'}</span>
              {selectedInquiry.orderId && (
                <>
                  <span>·</span>
                  <span className="font-mono text-slate-700">{tr('order_prefix', 'Order #')}{selectedInquiry.orderId}</span>
                </>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {selectedInquiry.subject || tr('customer_inquiry_fallback', 'Customer Inquiry')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition border-0 bg-transparent cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase block">{tr('customer_name_label', 'Customer Name')}</span>
            <span className="font-bold text-slate-900 mt-0.5 block">{selectedInquiry.name}</span>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase block">{tr('email_address_label', 'Email Address')}</span>
            <a href={`mailto:${selectedInquiry.email}`} className="font-semibold text-emerald-700 hover:underline mt-0.5 block break-all">
              {selectedInquiry.email}
            </a>
          </div>
          {selectedInquiry.phone && (
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase block">{tr('phone_whatsapp_label', 'Phone / WhatsApp')}</span>
              <a href={`tel:${selectedInquiry.phone}`} className="font-semibold text-slate-800 hover:underline mt-0.5 block font-mono tabular-nums">
                {selectedInquiry.phone}
              </a>
            </div>
          )}
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase block">{tr('submitted_label', 'Submitted')}</span>
            <span className="text-slate-600 font-mono tabular-nums mt-0.5 block">
              {selectedInquiry.createdAt ? new Date(selectedInquiry.createdAt).toLocaleString() : 'N/A'}
            </span>
          </div>
        </div>

        {/* Conversation Thread */}
        <div className="space-y-2">
          <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            {tr('conversation_thread_label', 'Conversation Thread')} ({threadMessages.length})
          </label>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {threadMessages.map((msg) => {
              const isCustomer = msg.senderRole === 'Customer';
              return (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-xl text-xs border ${
                    isCustomer
                      ? 'bg-slate-50 border-slate-200 text-slate-800'
                      : 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-1">
                    <span className={`font-bold ${isCustomer ? 'text-slate-900' : 'text-emerald-800'}`}>
                      {isCustomer ? `${msg.senderName} (${tr('customer_tag', 'Customer')})` : `${msg.senderName} (${tr('store_team_tag', 'Store Team')})`}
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
        </div>

        {/* Status & Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">{tr('status_label', 'Status')}</label>
            <select
              value={modalStatus}
              onChange={(e) => setModalStatus(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="unread">{tr('inq_status_unread_new', 'Unread / New')}</option>
              <option value="read">{tr('inq_status_read_reviewed', 'Read / Reviewed')}</option>
              <option value="in_progress">{tr('inq_status_in_progress', 'In Progress')}</option>
              <option value="replied">{tr('inq_status_replied_resolved', 'Replied / Resolved')}</option>
              <option value="archived">{tr('inq_status_archived_closed', 'Archived / Closed')}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">{tr('priority_label', 'Priority')}</label>
            <select
              value={modalPriority}
              onChange={(e) => setModalPriority(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="low">{tr('priority_low', 'Low')}</option>
              <option value="normal">{tr('priority_normal', 'Normal')}</option>
              <option value="high">{tr('priority_high', 'High')}</option>
              <option value="urgent">{tr('priority_urgent', 'Urgent')}</option>
            </select>
          </div>
        </div>

        {/* Compose Reply */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">
              {tr('send_reply_thread_label', 'Send Reply to Customer Portal Thread')}
            </label>
            <span className="text-[11px] text-slate-400">
              {tr('visible_to_customer_hint', 'Visible to customer in My Account')}
            </span>
          </div>
          <textarea
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={tr('reply_thread_placeholder', 'Write a clear response to post to the customer conversation thread...')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs leading-relaxed text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <a
              href={`mailto:${encodeURIComponent(selectedInquiry.email)}?subject=${encodeURIComponent(`Re: [Ticket #${selectedInquiry.id}] ${selectedInquiry.subject || 'Customer Inquiry'}`)}&body=${encodeURIComponent(`Dear ${selectedInquiry.name},\n\nThank you for contacting ${storeTitle} regarding Ticket #${selectedInquiry.id}.\n\n${replyText ? replyText + '\n\n' : ''}Best regards,\nCustomer Support Team`)}`}
              onClick={() => setModalStatus('in_progress')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition whitespace-normal sm:whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span>{tr('email_draft_btn', 'Email Draft')}</span>
            </a>

            {selectedInquiry.phone && (
              <a
                href={`https://wa.me/${selectedInquiry.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${selectedInquiry.name}, thank you for contacting ${storeTitle === 'us' ? 'our store' : storeTitle} (Ticket #${selectedInquiry.id}). ${replyText ? replyText : 'We are reviewing your inquiry and will update you shortly.'}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setModalStatus('in_progress')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition whitespace-normal sm:whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-700" />
                <span>{tr('whatsapp_btn', 'WhatsApp')}</span>
              </a>
            )}
          </div>
        </div>

        {/* Private Admin Notes */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            {tr('private_staff_notes_label', 'Internal Staff Notes (Never shown to customer)')}
          </label>
          <input
            type="text"
            value={adminNotesText}
            onChange={(e) => setAdminNotesText(e.target.value)}
            placeholder={tr('private_staff_notes_placeholder', 'Private staff notes...')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap"
          >
            {tr('close_btn', 'Close')}
          </button>

          <button
            type="button"
            disabled={isUpdating}
            onClick={onSaveChanges}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl transition border-0 cursor-pointer flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap disabled:opacity-60"
          >
            {isUpdating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : replyText.trim() ? (
              <Send className="w-3.5 h-3.5" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span>{isUpdating ? tr('saving_btn', 'Saving...') : replyText.trim() ? tr('send_reply_save_btn', 'Send Reply & Save') : tr('save_updates_btn', 'Save Updates')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
