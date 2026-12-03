import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Search,
  X,
  Headphones
} from 'lucide-react';
import { ContactInquiry, Customer, Order } from '../../../types';
import { getCustomerAuthHeaders } from './customerInquiryHelpers';
import { CustomerInquiryCreateForm } from './CustomerInquiryCreateForm';
import { CustomerInquiryThreadItem } from './CustomerInquiryThreadItem';
import { extractNormalizedPhone } from '../../../utils/customerFormatters';

interface CustomerInquiriesSectionProps {
  customer: Customer;
  orders: Order[];
  t?: (key: string) => string;
}

export function CustomerInquiriesSection({ customer, orders, t }: CustomerInquiriesSectionProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const categoryLabels: Record<string, string> = {
    general: tr('category_general_inquiry', 'General Inquiry'),
    order: tr('category_order_issue', 'Order Issue'),
    delivery: tr('category_delivery_courier', 'Delivery & Courier'),
    payment: tr('category_payment_bank_slip', 'Payment & Bank Slip'),
    product: tr('category_product_question', 'Product / Service Question'),
    account: tr('category_account_profile', 'Account & Profile'),
    service: tr('category_general_inquiry', 'Booking / Reservation')
  };

  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'in_progress' | 'replied' | 'archived'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // New inquiry / support form state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [requestType, setRequestType] = useState<'support' | 'inquiry'>('support');
  const [category, setCategory] = useState('order');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [orderId, setOrderId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Thread reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySubmittingId, setReplySubmittingId] = useState<string | null>(null);

  const loadCustomerInquiries = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/v1/customer/inquiries', {
        method: 'GET',
        headers: getCustomerAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Unable to load support requests (HTTP ${res.status})`);
      }
      const list: ContactInquiry[] = Array.isArray(data.inquiries) ? data.inquiries : [];
      setInquiries(list);
      if (list.length > 0 && !expandedId) {
        setExpandedId(list[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not load your inquiries & support requests.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerInquiries();
  }, [customer?.email, customer?.id]);

  const counts = useMemo(() => ({
    total: inquiries.length,
    open: inquiries.filter((i) => i.status === 'unread' || i.status === 'read').length,
    inProgress: inquiries.filter((i) => i.status === 'in_progress').length,
    replied: inquiries.filter((i) => i.status === 'replied').length
  }), [inquiries]);

  const filtered = useMemo(() => {
    return inquiries.filter((inq) => {
      if (statusFilter !== 'all' && inq.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (inq.id && inq.id.toLowerCase().includes(q)) ||
        (inq.subject && inq.subject.toLowerCase().includes(q)) ||
        (inq.message && inq.message.toLowerCase().includes(q)) ||
        (inq.orderId && inq.orderId.toLowerCase().includes(q))
      );
    });
  }, [inquiries, statusFilter, searchQuery]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateFeedback(null);

    if (!subject.trim()) {
      setCreateFeedback({ type: 'error', text: 'Please enter a subject for your request.' });
      return;
    }
    if (!message.trim()) {
      setCreateFeedback({ type: 'error', text: 'Please describe your question or issue.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/v1/customer/inquiries', {
        method: 'POST',
        headers: getCustomerAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          requestType,
          category,
          priority,
          orderId: orderId || undefined,
          subject: subject.trim(),
          message: message.trim(),
          phone: extractNormalizedPhone(customer.phone) || undefined
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Submission failed (HTTP ${res.status})`);
      }

      if (data.inquiry) {
        setInquiries((prev) => [data.inquiry, ...prev]);
        setExpandedId(data.inquiry.id);
      } else {
        await loadCustomerInquiries();
      }

      setSubject('');
      setMessage('');
      setOrderId('');
      setPriority('normal');
      setIsCreateOpen(false);
      setCreateFeedback({ type: 'success', text: 'Your inquiry has been submitted to the store support team.' });
    } catch (err: any) {
      setCreateFeedback({ type: 'error', text: err.message || 'Failed to submit support request.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFollowUpReply = async (inquiryId: string) => {
    const draft = (replyDrafts[inquiryId] || '').trim();
    if (!draft) return;

    setReplySubmittingId(inquiryId);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/v1/customer/inquiries/${encodeURIComponent(inquiryId)}/reply`, {
        method: 'POST',
        headers: getCustomerAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ message: draft })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Failed to send reply (HTTP ${res.status})`);
      }

      if (data.inquiry) {
        setInquiries((prev) => prev.map((item) => (item.id === inquiryId ? data.inquiry : item)));
      }
      setReplyDrafts((prev) => ({ ...prev, [inquiryId]: '' }));
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not send follow-up reply.');
    } finally {
      setReplySubmittingId(null);
    }
  };

  return (
    <section
      id="customer-inquiries-support-section"
      className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 space-y-5 text-left"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              {tr('cust_inquiries_support_title', 'Inquiries & Store Support')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {tr('cust_inquiries_support_desc', 'Ask product questions, track order assistance tickets, and reply directly to our store team.')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            onClick={loadCustomerInquiries}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap break-words max-w-full disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{tr('refresh_btn', 'Refresh')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateFeedback(null);
              setIsCreateOpen((v) => !v);
            }}
            id="customer-new-inquiry-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap break-words max-w-full"
          >
            {isCreateOpen ? <X className="w-3.5 h-3.5 shrink-0" /> : <Plus className="w-3.5 h-3.5 shrink-0" />}
            <span>{isCreateOpen ? tr('close_btn', 'Close Form') : tr('new_inquiry_ticket_btn', 'New Inquiry / Support')}</span>
          </button>
        </div>
      </div>

      {/* Inline KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">{tr('total_requests', 'Total Requests')}</span>
          <span className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5 block">
            {counts.total}
          </span>
        </div>
        <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 block">{tr('status_awaiting_reply', 'Awaiting Reply')}</span>
          <span className="text-lg font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums mt-0.5 block">
            {counts.open}
          </span>
        </div>
        <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-400 block">{tr('inq_status_in_progress', 'In Progress')}</span>
          <span className="text-lg font-bold text-indigo-700 dark:text-indigo-400 font-mono tabular-nums mt-0.5 block">
            {counts.inProgress}
          </span>
        </div>
        <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 block">{tr('ticket_status_active_replied', 'Store Replied')}</span>
          <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-0.5 block">
            {counts.replied}
          </span>
        </div>
      </div>

      {createFeedback && (
        <div
          className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
            createFeedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
              : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
          }`}
        >
          {createFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{createFeedback.text}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isCreateOpen && (
        <CustomerInquiryCreateForm
          customerEmail={customer.email}
          requestType={requestType}
          setRequestType={setRequestType}
          category={category}
          setCategory={setCategory}
          priority={priority}
          setPriority={setPriority}
          orderId={orderId}
          setOrderId={setOrderId}
          subject={subject}
          setSubject={setSubject}
          message={message}
          setMessage={setMessage}
          orders={orders}
          isSubmitting={isSubmitting}
          onCancel={() => setIsCreateOpen(false)}
          onSubmit={handleCreateSubmit}
          tr={tr}
        />
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('inq_search_placeholder', 'Search by ticket ID, order ID, subject, or message...')}
            className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'unread', 'in_progress', 'replied', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full ${
                statusFilter === st
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {st === 'all' ? tr('all_label', 'All') : st === 'unread' ? tr('ticket_status_open', 'Open') : st === 'in_progress' ? tr('inq_status_in_progress', 'In Progress') : st === 'replied' ? tr('inq_status_replied', 'Replied') : tr('ticket_status_closed', 'Closed')}
            </button>
          ))}
        </div>
      </div>

      {/* Inquiries & Thread List */}
      {isLoading ? (
        <div className="py-10 text-center space-y-2">
          <RefreshCw className="w-6 h-6 text-emerald-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-500 dark:text-slate-400">{tr('loading_inquiries', 'Loading your support conversations...')}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2.5">
          <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {inquiries.length === 0 ? tr('no_cust_inquiries_title', 'No Inquiries or Support Tickets Yet') : tr('no_inquiries_found', 'No Matching Requests')}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {inquiries.length === 0
              ? tr('no_cust_inquiries_desc', 'Need help with an order, delivery, payment, or product specification? Open a request to message the store directly.')
              : tr('adjust_filters_hint', 'Try clearing your search or status filter.')}
          </p>
          {inquiries.length === 0 && (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('new_inquiry_ticket_btn', 'Create Support Request')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {filtered.map((inq) => (
            <CustomerInquiryThreadItem
              key={inq.id}
              inq={inq}
              isExpanded={expandedId === inq.id}
              onToggleExpand={() => setExpandedId(expandedId === inq.id ? null : inq.id)}
              categoryLabels={categoryLabels}
              replyDraft={replyDrafts[inq.id] || ''}
              onChangeReplyDraft={(val) => setReplyDrafts((prev) => ({ ...prev, [inq.id]: val }))}
              replySubmitting={replySubmittingId === inq.id}
              onSendReply={() => handleFollowUpReply(inq.id)}
              tr={tr}
            />
          ))}
        </div>
      )}
    </section>
  );
}
