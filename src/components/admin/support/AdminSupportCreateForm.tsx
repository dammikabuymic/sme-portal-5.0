import React from 'react';
import { RefreshCw, Send } from 'lucide-react';

interface AdminSupportCreateFormProps {
  requestType: 'support' | 'inquiry';
  setRequestType: (val: 'support' | 'inquiry') => void;
  category: string;
  setCategory: (val: string) => void;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  setPriority: (val: 'low' | 'normal' | 'high' | 'urgent') => void;
  subject: string;
  setSubject: (val: string) => void;
  message: string;
  setMessage: (val: string) => void;
  isCreating: boolean;
  categoryOptions: Array<{ value: string; label: string }>;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
  tr: (key: string, fallback: string) => string;
}

export const AdminSupportCreateForm: React.FC<AdminSupportCreateFormProps> = ({
  requestType,
  setRequestType,
  category,
  setCategory,
  priority,
  setPriority,
  subject,
  setSubject,
  message,
  setMessage,
  isCreating,
  categoryOptions,
  onCancel,
  onSubmit,
  tr
}) => (
  <form
    onSubmit={onSubmit}
    className="bg-white p-5 rounded-2xl border border-indigo-200 space-y-4"
  >
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
      <h3 className="text-sm font-bold text-slate-900">{tr('submit_request_superadmin', 'Submit Request to Platform Support')}</h3>
      <span className="text-[11px] text-slate-500">{tr('escalated_ops_desk', 'Escalated to Platform Operations Desk')}</span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div>
        <label className="text-[11px] font-semibold text-slate-600 block mb-1">{tr('request_type_label', 'Request Type')}</label>
        <select
          value={requestType}
          onChange={(e) => setRequestType(e.target.value as any)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
        >
          <option value="support">{tr('support_ticket_badge', 'Support Ticket')}</option>
          <option value="inquiry">{tr('platform_inquiry_opt', 'Platform Inquiry')}</option>
        </select>
      </div>

      <div>
        <label className="text-[11px] font-semibold text-slate-600 block mb-1">{tr('category_label', 'Category')}</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
        >
          {categoryOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-[11px] font-semibold text-slate-600 block mb-1">{tr('priority_label', 'Priority')}</label>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as any)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
        >
          <option value="low">{tr('priority_low', 'Low')}</option>
          <option value="normal">{tr('priority_normal', 'Normal')}</option>
          <option value="high">{tr('priority_high', 'High')}</option>
          <option value="urgent">{tr('priority_urgent', 'Urgent')}</option>
        </select>
      </div>
    </div>

    <div>
      <label className="text-[11px] font-semibold text-slate-600 block mb-1">{tr('subject_req_label', 'Subject *')}</label>
      <input
        type="text"
        required
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder={tr('support_subject_placeholder', 'e.g. Custom domain SSL verification or payment webhook setup')}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
      />
    </div>

    <div>
      <label className="text-[11px] font-semibold text-slate-600 block mb-1">{tr('details_req_label', 'Details *')}</label>
      <textarea
        rows={4}
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={tr('support_details_placeholder', 'Describe the issue, affected feature, or platform question...')}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
      />
    </div>

    <div className="flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap"
      >
        {tr('cancel_btn', 'Cancel')}
      </button>
      <button
        type="submit"
        disabled={isCreating}
        id="admin-submit-support-ticket-btn"
        className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap disabled:opacity-50"
      >
        {isCreating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
        <span>{isCreating ? tr('submitting_btn', 'Submitting...') : tr('submit_support_btn', 'Submit Request')}</span>
      </button>
    </div>
  </form>
);
