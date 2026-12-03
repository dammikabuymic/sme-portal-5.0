import React from 'react';
import { RefreshCw, Send } from 'lucide-react';
import { Order } from '../../../types';

interface CustomerInquiryCreateFormProps {
  customerEmail: string;
  requestType: 'support' | 'inquiry';
  setRequestType: (val: 'support' | 'inquiry') => void;
  category: string;
  setCategory: (val: string) => void;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  setPriority: (val: 'low' | 'normal' | 'high' | 'urgent') => void;
  orderId: string;
  setOrderId: (val: string) => void;
  subject: string;
  setSubject: (val: string) => void;
  message: string;
  setMessage: (val: string) => void;
  orders: Order[];
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
  tr: (key: string, fallback: string) => string;
}

export const CustomerInquiryCreateForm: React.FC<CustomerInquiryCreateFormProps> = ({
  customerEmail,
  requestType,
  setRequestType,
  category,
  setCategory,
  priority,
  setPriority,
  orderId,
  setOrderId,
  subject,
  setSubject,
  message,
  setMessage,
  orders,
  isSubmitting,
  onCancel,
  onSubmit,
  tr
}) => (
  <form
    onSubmit={onSubmit}
    className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-4"
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="text-sm font-bold text-slate-900 dark:text-white break-words">
        {tr('submit_request_superadmin', 'Submit Inquiry or Support Request')}
      </h4>
      <span className="text-[11px] text-slate-500 dark:text-slate-400 break-all max-w-full">
        {customerEmail}
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div>
        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
          {tr('request_type_label', 'Request Type')}
        </label>
        <select
          value={requestType}
          onChange={(e) => setRequestType(e.target.value as 'support' | 'inquiry')}
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          <option value="support">{tr('support_ticket_badge', 'Support Request')}</option>
          <option value="inquiry">{tr('general_inquiry_default', 'General Inquiry')}</option>
        </select>
      </div>

      <div>
        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
          {tr('category_label', 'Category')}
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          <option value="order">{tr('category_order_issue', 'Order Issue')}</option>
          <option value="delivery">{tr('category_delivery_courier', 'Delivery & Courier')}</option>
          <option value="payment">{tr('category_payment_bank_slip', 'Payment & Bank Slip')}</option>
          <option value="product">{tr('category_product_question', 'Product / Service')}</option>
          <option value="account">{tr('category_account_profile', 'Account & Profile')}</option>
          <option value="general">{tr('category_general_inquiry', 'General Inquiry')}</option>
        </select>
      </div>

      <div>
        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
          {tr('priority_label', 'Priority')}
        </label>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as any)}
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          <option value="low">{tr('priority_low', 'Low')}</option>
          <option value="normal">{tr('priority_normal', 'Normal')}</option>
          <option value="high">{tr('priority_high', 'High')}</option>
          <option value="urgent">{tr('priority_urgent', 'Urgent')}</option>
        </select>
      </div>

      <div>
        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
          {tr('inquiry_order_ref_label', 'Related Order (Optional)')}
        </label>
        <select
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        >
          <option value="">{tr('all_label', 'No specific order')}</option>
          {orders.map((ord) => (
            <option key={ord.id} value={ord.id}>
              {ord.id} · LKR {(ord.total || 0).toLocaleString()}
            </option>
          ))}
        </select>
      </div>
    </div>

    <div>
      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
        {tr('subject_req_label', 'Subject *')}
      </label>
      <input
        type="text"
        required
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="e.g. Delivery schedule update or item inquiry"
        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
      />
    </div>

    <div>
      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
        {tr('details_req_label', 'Details *')}
      </label>
      <textarea
        rows={3}
        required
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Provide details so our store team can assist you promptly..."
        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
      />
    </div>

    <div className="flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full"
      >
        {tr('cancel_btn', 'Cancel')}
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        id="customer-submit-inquiry-btn"
        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap break-words max-w-full disabled:opacity-50"
      >
        {isSubmitting ? <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" /> : <Send className="w-3.5 h-3.5 shrink-0" />}
        <span>{isSubmitting ? tr('submitting_btn', 'Submitting...') : tr('send_reply_btn', 'Send Request')}</span>
      </button>
    </div>
  </form>
);
