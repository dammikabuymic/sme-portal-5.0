import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Search,
  RefreshCw,
  Mail
} from 'lucide-react';
import { StoreDatabase, ContactInquiry } from '../../types';
import { InquiryDetailModal } from './inquiries/InquiryDetailModal';
import { InquiriesKpiStrip, InquiriesTableSection } from './inquiries/InquiriesTableSection';
import { DirectCommunicationsPanel } from './common/DirectCommunicationsPanel';
import { getT } from './adminHelpers';

interface InquiriesTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  t?: (key: string) => string;
  externalSearchQuery?: string;
}

export default function InquiriesTab({
  db,
  onSaveDb,
  triggerStatus,
  activeLanguage = 'en',
  t,
  externalSearchQuery
}: InquiriesTabProps) {
  const translate = t || getT(activeLanguage || (db.config?.adminDefaultLanguage as any) || 'en');
  const tr = (key: string, fallback: string) => translate(key) || fallback;
  const [inquiries, setInquiries] = useState<ContactInquiry[]>(() => db.inquiries || []);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const lastExtSearchRef = React.useRef(externalSearchQuery || '');

  useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== lastExtSearchRef.current) {
      lastExtSearchRef.current = externalSearchQuery;
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read' | 'in_progress' | 'replied' | 'archived'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'support' | 'inquiry'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'urgent' | 'high' | 'normal' | 'low'>('all');
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiry | null>(null);

  const [replyText, setReplyText] = useState('');
  const [adminNotesText, setAdminNotesText] = useState('');
  const [modalStatus, setModalStatus] = useState<ContactInquiry['status']>('unread');
  const [modalPriority, setModalPriority] = useState<string>('normal');
  const [isUpdating, setIsUpdating] = useState(false);
  const [viewMode, setViewMode] = useState<'threads' | 'compose'>('threads');

  const fetchInquiries = async () => {
    setIsLoading(true);
    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const res = await fetch('/api/inquiries', {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.inquiries)) {
        setInquiries(data.inquiries);
        onSaveDb({ ...db, inquiries: data.inquiries });
      } else {
        setInquiries(db.inquiries || []);
      }
    } catch (err: any) {
      console.warn('[InquiriesTab] Refresh error:', err.message);
      setInquiries(db.inquiries || []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((inq) => {
      if (statusFilter !== 'all' && inq.status !== statusFilter) return false;
      if (typeFilter !== 'all' && (inq.requestType || 'inquiry') !== typeFilter) return false;
      if (priorityFilter !== 'all' && (inq.priority || 'normal') !== priorityFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (inq.id && inq.id.toLowerCase().includes(q)) ||
        (inq.name && inq.name.toLowerCase().includes(q)) ||
        (inq.email && inq.email.toLowerCase().includes(q)) ||
        (inq.subject && inq.subject.toLowerCase().includes(q)) ||
        (inq.message && inq.message.toLowerCase().includes(q)) ||
        (inq.orderId && inq.orderId.toLowerCase().includes(q))
      );
    });
  }, [inquiries, statusFilter, typeFilter, priorityFilter, searchQuery]);

  const counts = useMemo(() => ({
    total: inquiries.length,
    unread: inquiries.filter((i) => i.status === 'unread').length,
    inProgress: inquiries.filter((i) => i.status === 'in_progress').length,
    replied: inquiries.filter((i) => i.status === 'replied').length
  }), [inquiries]);

  const handleQuickStatusUpdate = async (id: string, newStatus: ContactInquiry['status']) => {
    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const res = await fetch(`/api/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.inquiry) {
        const nextList = inquiries.map((i) => (i.id === id ? data.inquiry : i));
        setInquiries(nextList);
        onSaveDb({ ...db, inquiries: nextList });
        setSelectedInquiry((curr) => (curr && curr.id === id ? data.inquiry : curr));
      }
    } catch (err: any) {
      console.warn('Quick status update error:', err.message);
    }
  };

  const handleOpenDetail = (inquiry: ContactInquiry) => {
    setSelectedInquiry(inquiry);
    setReplyText('');
    setAdminNotesText(inquiry.adminNotes || '');
    setModalStatus(inquiry.status);
    setModalPriority(inquiry.priority || 'normal');

    if (inquiry.status === 'unread') {
      setModalStatus('read');
      handleQuickStatusUpdate(inquiry.id, 'read');
    }
  };

  const handleSaveModalChanges = async () => {
    if (!selectedInquiry) return;
    setIsUpdating(true);

    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const trimmedReply = replyText.trim();
      const isSubmittingReply = Boolean(trimmedReply);
      const nextStatus = isSubmittingReply && (modalStatus === 'unread' || modalStatus === 'read')
        ? 'replied'
        : modalStatus;

      const res = await fetch(`/api/inquiries/${encodeURIComponent(selectedInquiry.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({
          status: nextStatus,
          priority: modalPriority,
          adminNotes: adminNotesText.trim(),
          replyMessage: trimmedReply || undefined,
          markAsReplied: isSubmittingReply
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || tr('inquiry_update_failed_toast', 'Failed to update inquiry.'));
      }

      const updated = data.inquiry || {
        ...selectedInquiry,
        status: nextStatus,
        priority: modalPriority,
        adminNotes: adminNotesText.trim(),
        replyMessage: trimmedReply || selectedInquiry.replyMessage,
        repliedAt: isSubmittingReply ? new Date().toISOString() : selectedInquiry.repliedAt
      };

      const nextList = inquiries.map((i) => (i.id === selectedInquiry.id ? updated : i));
      setInquiries(nextList);
      onSaveDb({ ...db, inquiries: nextList });
      setSelectedInquiry(updated);
      setModalStatus(updated.status);
      if (isSubmittingReply) {
        setReplyText('');
      }

      triggerStatus(
        isSubmittingReply
          ? tr('inquiry_reply_sent_toast', 'Reply sent to customer thread and saved to database.')
          : tr('inquiry_notes_updated_toast', 'Inquiry status and notes updated.'),
        'success'
      );
    } catch (err: any) {
      triggerStatus(err.message || tr('inquiry_update_failed_toast', 'Failed to update inquiry.'), 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  const statusTabs: Array<{ id: 'all' | 'unread' | 'read' | 'in_progress' | 'replied' | 'archived'; label: string }> = [
    { id: 'all', label: tr('all_label', 'All') },
    { id: 'unread', label: tr('inq_status_unread', 'Unread') },
    { id: 'read', label: tr('inq_status_read', 'Read') },
    { id: 'in_progress', label: tr('inq_status_in_progress', 'In Progress') },
    { id: 'replied', label: tr('inq_status_replied', 'Replied') },
    { id: 'archived', label: tr('inq_status_archived', 'Archived') }
  ];

  return (
    <div className="space-y-4 sm:space-y-5 text-left font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 text-center sm:text-left">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-2">
            <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-700 shrink-0" />
            <span>{tr('inquiries_support_title', 'Customer Inquiries & Support Desk')}</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
            {tr('inquiries_support_desc', 'Review storefront inquiries, order support tickets, and two-way customer conversation threads.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 self-center sm:self-auto">
          <div className="flex flex-wrap items-center justify-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('threads')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                viewMode === 'threads' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900 bg-transparent'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('customer_threads_tab', 'Customer Threads')}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compose')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                viewMode === 'compose' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900 bg-transparent'
              }`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('direct_email_tab', 'Direct Email')}</span>
            </button>
          </div>

          {viewMode === 'threads' && (
            <button
              type="button"
              onClick={fetchInquiries}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] sm:text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{tr('refresh_btn', 'Refresh')}</span>
            </button>
          )}
        </div>
      </div>

      {viewMode === 'compose' ? (
        <DirectCommunicationsPanel
          mode="admin"
          triggerStatus={triggerStatus}
          contextTitle={typeof db.config?.title === 'string' ? db.config.title : (db.config?.title?.en || 'Store Communications')}
        />
      ) : (
        <>

      <InquiriesKpiStrip counts={counts} tr={tr} />

      {/* Filters */}
      <div className="bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 space-y-2.5 sm:space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5 sm:gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('inq_search_placeholder', 'Search by ID, order ref, customer name, email, or subject...')}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] sm:text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-600 text-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="all">{tr('all_types', 'All Types')}</option>
              <option value="support">{tr('support_requests_opt', 'Support Requests')}</option>
              <option value="inquiry">{tr('general_inquiries_opt', 'General Inquiries')}</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as any)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="all">{tr('all_priorities', 'All Priorities')}</option>
              <option value="urgent">{tr('priority_urgent', 'Urgent')}</option>
              <option value="high">{tr('priority_high', 'High')}</option>
              <option value="normal">{tr('priority_normal', 'Normal')}</option>
              <option value="low">{tr('priority_low', 'Low')}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pb-0.5">
          {statusTabs.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                statusFilter === st.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <InquiriesTableSection
        inquiries={inquiries}
        filteredInquiries={filteredInquiries}
        isLoading={isLoading}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        priorityFilter={priorityFilter}
        onOpenDetail={handleOpenDetail}
        tr={tr}
      />
        </>
      )}

      {selectedInquiry && (
        <InquiryDetailModal
          db={db}
          selectedInquiry={selectedInquiry}
          modalStatus={modalStatus}
          setModalStatus={setModalStatus}
          modalPriority={modalPriority}
          setModalPriority={setModalPriority}
          replyText={replyText}
          setReplyText={setReplyText}
          adminNotesText={adminNotesText}
          setAdminNotesText={setAdminNotesText}
          isUpdating={isUpdating}
          onClose={() => setSelectedInquiry(null)}
          onSaveChanges={handleSaveModalChanges}
          t={translate}
        />
      )}
    </div>
  );
}
