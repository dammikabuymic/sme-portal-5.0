import React, { useState, useEffect, useMemo } from 'react';
import {
  LifeBuoy,
  Plus,
  RefreshCw,
  Search,
  X
} from 'lucide-react';
import { AdminSupportTicket, StoreDatabase } from '../../types';
import { getT } from './adminHelpers';
import {
  getAdminSupportHeaders,
  getSupportCategoryOptions
} from './support/adminSupportHelpers';
import { AdminSupportCreateForm } from './support/AdminSupportCreateForm';
import { AdminSupportTicketWorkspace } from './support/AdminSupportTicketWorkspace';

interface AdminSupportTabProps {
  db: StoreDatabase;
  onSaveDb?: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  t?: (key: string) => string;
}

export default function AdminSupportTab({
  db,
  triggerStatus,
  activeLanguage = 'en',
  t
}: AdminSupportTabProps) {
  const translate = t || getT(activeLanguage || (db?.config?.adminDefaultLanguage as any) || 'en');
  const tr = (key: string, fallback: string) => translate(key) || fallback;

  const categoryOptions = getSupportCategoryOptions(tr);

  const getCategoryLabel = (val?: string) =>
    categoryOptions.find((c) => c.value === val)?.label || (val ? val.replace('_', ' ') : tr('support_cat_general', 'General'));
  const [tickets, setTickets] = useState<AdminSupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'awaiting_merchant' | 'resolved' | 'closed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Create form state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [requestType, setRequestType] = useState<'support' | 'inquiry'>('support');
  const [category, setCategory] = useState('technical');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const fetchTickets = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/support/tickets', {
        headers: getAdminSupportHeaders(),
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Failed to load support tickets (HTTP ${res.status})`);
      }
      const list: AdminSupportTicket[] = Array.isArray(data.tickets) ? data.tickets : [];
      setTickets(list);
      if (list.length > 0 && (!selectedId || !list.some((t) => t.id === selectedId))) {
        setSelectedId(list[0].id);
      }
    } catch (err: any) {
      triggerStatus(err.message || tr('support_load_failed_toast', 'Could not load platform support tickets.'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const counts = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    active: tickets.filter((t) => t.status === 'in_progress' || t.status === 'awaiting_merchant').length,
    resolved: tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length
  }), [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (t.id && t.id.toLowerCase().includes(q)) ||
        (t.subject && t.subject.toLowerCase().includes(q)) ||
        (t.message && t.message.toLowerCase().includes(q)) ||
        (t.category && t.category.toLowerCase().includes(q))
      );
    });
  }, [tickets, statusFilter, searchQuery]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || null,
    [tickets, selectedId]
  );

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || subject.trim().length < 3) {
      triggerStatus(tr('support_subject_required_err', 'Please enter a subject (at least 3 characters).'), 'error');
      return;
    }
    if (!message.trim() || message.trim().length < 5) {
      triggerStatus(tr('support_message_required_err', 'Please describe your support request or inquiry.'), 'error');
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch('/api/v1/support/tickets', {
        method: 'POST',
        headers: getAdminSupportHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          requestType,
          category,
          priority,
          subject: subject.trim(),
          message: message.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Submission failed (HTTP ${res.status})`);
      }

      if (data.ticket) {
        setTickets((prev) => [data.ticket, ...prev]);
        setSelectedId(data.ticket.id);
      }
      setSubject('');
      setMessage('');
      setPriority('normal');
      setIsCreateOpen(false);
      triggerStatus(tr('support_created_toast', 'Support request sent to Platform Desk.'), 'success');
    } catch (err: any) {
      triggerStatus(err.message || tr('support_create_failed_toast', 'Failed to submit support request.'), 'error');
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    setIsReplying(true);
    try {
      const res = await fetch(`/api/v1/support/tickets/${encodeURIComponent(selectedTicket.id)}/reply`, {
        method: 'POST',
        headers: getAdminSupportHeaders(),
        credentials: 'include',
        body: JSON.stringify({ message: replyText.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Failed to post reply (HTTP ${res.status})`);
      }
      if (data.ticket) {
        setTickets((prev) => prev.map((t) => (t.id === data.ticket.id ? data.ticket : t)));
      }
      setReplyText('');
      triggerStatus(tr('support_replied_toast', 'Follow-up reply sent.'), 'success');
    } catch (err: any) {
      triggerStatus(err.message || tr('support_reply_failed_toast', 'Could not send reply.'), 'error');
    } finally {
      setIsReplying(false);
    }
  };

  const handleToggleCloseStatus = async (nextStatus: 'open' | 'closed') => {
    if (!selectedTicket) return;
    setIsUpdatingStatus(true);
    try {
      const res = await fetch(`/api/v1/support/tickets/${encodeURIComponent(selectedTicket.id)}/status`, {
        method: 'PATCH',
        headers: getAdminSupportHeaders(),
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Failed to update status (HTTP ${res.status})`);
      }
      if (data.ticket) {
        setTickets((prev) => prev.map((t) => (t.id === data.ticket.id ? data.ticket : t)));
      }
      triggerStatus(nextStatus === 'closed' ? tr('support_closed_toast', 'Support ticket closed.') : tr('support_reopened_toast', 'Support ticket reopened.'), 'success');
    } catch (err: any) {
      triggerStatus(err.message || tr('support_status_failed_toast', 'Could not update ticket status.'), 'error');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const statusFiltersList: Array<{ id: 'all' | 'open' | 'in_progress' | 'awaiting_merchant' | 'resolved' | 'closed'; label: string }> = [
    { id: 'all', label: tr('all_label', 'All') },
    { id: 'open', label: tr('ticket_status_open', 'Open') },
    { id: 'in_progress', label: tr('inq_status_in_progress', 'In Progress') },
    { id: 'awaiting_merchant', label: tr('replied_filter_btn', 'Replied') },
    { id: 'resolved', label: tr('ticket_status_resolved', 'Resolved') },
    { id: 'closed', label: tr('ticket_status_closed', 'Closed') }
  ];

  return (
    <div className="space-y-4 sm:space-y-5 text-left font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 text-center sm:text-left">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-2">
            <LifeBuoy className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600 shrink-0" />
            <span>{tr('platform_support_desk_title', 'Platform Support Desk')}</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
            {tr('platform_support_desk_desc', 'Direct communication channel between merchant administrators and platform support engineers.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
          <button
            type="button"
            onClick={fetchTickets}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] sm:text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{tr('refresh_btn', 'Refresh')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen((v) => !v)}
            id="admin-new-support-ticket-btn"
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] sm:text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap text-left"
          >
            {isCreateOpen ? <X className="w-3.5 h-3.5 shrink-0" /> : <Plus className="w-3.5 h-3.5 shrink-0" />}
            <span>{isCreateOpen ? tr('cancel_btn', 'Cancel') : tr('new_support_request_btn', 'New Support Request')}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">{tr('total_requests', 'Total Requests')}</span>
          <span className="text-lg sm:text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1 block">{counts.total}</span>
        </div>
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
          <span className="text-[10px] sm:text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">{tr('ticket_status_open', 'Open')}</span>
          <span className="text-lg sm:text-2xl font-bold text-amber-700 font-mono tabular-nums mt-1 block">{counts.open}</span>
        </div>
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
          <span className="text-[10px] sm:text-[11px] font-semibold text-indigo-700 uppercase tracking-wider block">{tr('ticket_status_active_replied', 'Active / Replied')}</span>
          <span className="text-lg sm:text-2xl font-bold text-indigo-700 font-mono tabular-nums mt-1 block">{counts.active}</span>
        </div>
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 text-center sm:text-left">
          <span className="text-[10px] sm:text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">{tr('ticket_status_resolved', 'Resolved')}</span>
          <span className="text-lg sm:text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1 block">{counts.resolved}</span>
        </div>
      </div>

      {isCreateOpen && (
        <AdminSupportCreateForm
          requestType={requestType}
          setRequestType={setRequestType}
          category={category}
          setCategory={setCategory}
          priority={priority}
          setPriority={setPriority}
          subject={subject}
          setSubject={setSubject}
          message={message}
          setMessage={setMessage}
          isCreating={isCreating}
          categoryOptions={categoryOptions}
          onCancel={() => setIsCreateOpen(false)}
          onSubmit={handleCreateTicket}
          tr={tr}
        />
      )}

      {/* Filters */}
      <div className="bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 flex flex-col md:flex-row gap-2.5 sm:gap-3 justify-between items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('search_support_placeholder', 'Search support tickets by ID, subject, or category...')}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] sm:text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5">
          {statusFiltersList.map((st) => (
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

      {/* Split Workspace */}
      {isLoading && tickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-500">{tr('loading_support_tickets', 'Loading your platform support tickets...')}</p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2.5">
          <LifeBuoy className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-sm font-bold text-slate-700">{tr('no_support_requests_found', 'No Support Requests Found')}</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {tickets.length === 0
              ? tr('no_support_empty_hint', 'Open a support ticket or platform inquiry whenever you need help from platform operations.')
              : tr('no_support_filter_hint', 'No tickets match your current search or status filter.')}
          </p>
          {tickets.length === 0 && (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('create_first_support_btn', 'Create First Support Request')}</span>
            </button>
          )}
        </div>
      ) : (
        <AdminSupportTicketWorkspace
          filteredTickets={filteredTickets}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          selectedTicket={selectedTicket}
          isUpdatingStatus={isUpdatingStatus}
          replyText={replyText}
          setReplyText={setReplyText}
          isReplying={isReplying}
          getCategoryLabel={getCategoryLabel}
          onToggleCloseStatus={handleToggleCloseStatus}
          onSendReply={handleSendReply}
          tr={tr}
        />
      )}
    </div>
  );
}
