import React, { useState, useEffect, useMemo } from 'react';
import {
  LifeBuoy,
  RefreshCw,
  Search,
  Mail
} from 'lucide-react';
import { AdminSupportTicket } from '../../../types';
import { DirectCommunicationsPanel } from '../common/DirectCommunicationsPanel';
import { SuperAdminTicketWorkspace } from './support/SuperAdminTicketWorkspace';

interface SuperAdminSupportDeskProps {
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
}

function getSuperAdminHeaders(): Record<string, string> {
  let token = '';
  try {
    token = sessionStorage.getItem('csrlmpToken') || '';
  } catch {}
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export default function SuperAdminSupportDesk({ triggerStatus }: SuperAdminSupportDeskProps) {
  const [tickets, setTickets] = useState<AdminSupportTicket[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    awaitingMerchant: 0,
    resolved: 0,
    urgent: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [tenantFilter, setTenantFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Selected ticket edit state
  const [editStatus, setEditStatus] = useState('open');
  const [editPriority, setEditPriority] = useState('normal');
  const [internalNotes, setInternalNotes] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [viewMode, setViewMode] = useState<'tickets' | 'compose'>('tickets');

  const fetchCentralTickets = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/central/support/tickets', {
        headers: getSuperAdminHeaders(),
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || `Failed to load support desk (HTTP ${res.status})`);
      }
      const list: AdminSupportTicket[] = Array.isArray(data.tickets) ? data.tickets : [];
      setTickets(list);
      if (data.counts) {
        setCounts(data.counts);
      }
      if (list.length > 0 && (!selectedId || !list.some((t) => t.id === selectedId))) {
        setSelectedId(list[0].id);
      }
    } catch (err: any) {
      triggerStatus(err.message || 'Unable to load Admin Support Desk.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCentralTickets();
  }, []);

  const uniqueTenants = useMemo(() => {
    const map = new Map<string, string>();
    tickets.forEach((t) => {
      if (t.tenantId) {
        map.set(t.tenantId, t.tenantName || t.tenantId);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (tenantFilter !== 'all' && t.tenantId !== tenantFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (t.id && t.id.toLowerCase().includes(q)) ||
        (t.subject && t.subject.toLowerCase().includes(q)) ||
        (t.message && t.message.toLowerCase().includes(q)) ||
        (t.adminName && t.adminName.toLowerCase().includes(q)) ||
        (t.adminEmail && t.adminEmail.toLowerCase().includes(q)) ||
        (t.tenantName && t.tenantName.toLowerCase().includes(q)) ||
        (t.tenantId && t.tenantId.toLowerCase().includes(q))
      );
    });
  }, [tickets, statusFilter, priorityFilter, tenantFilter, searchQuery]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || null,
    [tickets, selectedId]
  );

  useEffect(() => {
    if (!selectedTicket) return;
    setEditStatus(selectedTicket.status || 'open');
    setEditPriority(selectedTicket.priority || 'normal');
    setInternalNotes(selectedTicket.internalNotes || '');
    setReplyText('');
  }, [selectedTicket?.id]);

  const handleSaveTicketUpdates = async () => {
    if (!selectedTicket) return;
    setIsSaving(true);
    try {
      const trimmedReply = replyText.trim();
      const targetStatus =
        trimmedReply && (editStatus === 'open' || editStatus === 'in_progress')
          ? 'awaiting_merchant'
          : editStatus;

      const res = await fetch(`/api/v1/central/support/tickets/${encodeURIComponent(selectedTicket.id)}`, {
        method: 'PATCH',
        headers: getSuperAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          status: targetStatus,
          priority: editPriority,
          internalNotes,
          replyMessage: trimmedReply || undefined
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || `Failed to update ticket (HTTP ${res.status})`);
      }

      if (data.ticket) {
        setTickets((prev) => prev.map((t) => (t.id === data.ticket.id ? data.ticket : t)));
        setEditStatus(data.ticket.status);
        setEditPriority(data.ticket.priority);
      }
      if (trimmedReply) {
        setReplyText('');
      }
      await fetchCentralTickets();
      triggerStatus(trimmedReply ? 'Reply dispatched to Store Admin & ticket saved.' : 'Ticket metadata saved.', 'success');
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to update ticket.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5 text-left font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-indigo-600" />
            <span>Merchant Admin Support &amp; Inquiries Desk</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Central queue of platform support tickets and inquiries submitted by Store Admins across all merchant tenants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('tickets')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                viewMode === 'tickets' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900 bg-transparent'
              }`}
            >
              <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
              <span>Ticket Queue</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compose')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                viewMode === 'compose' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900 bg-transparent'
              }`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>Direct Email</span>
            </button>
          </div>

          {viewMode === 'tickets' && (
            <button
              type="button"
              onClick={fetchCentralTickets}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Queue</span>
            </button>
          )}
        </div>
      </div>

      {viewMode === 'compose' ? (
        <DirectCommunicationsPanel mode="superadmin" triggerStatus={triggerStatus} />
      ) : (
        <>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 uppercase block">Total</span>
          <span className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5 block">{counts.total}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-amber-700 uppercase block">Open</span>
          <span className="text-xl font-bold text-amber-700 font-mono tabular-nums mt-0.5 block">{counts.open}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-indigo-700 uppercase block">In Progress</span>
          <span className="text-xl font-bold text-indigo-700 font-mono tabular-nums mt-0.5 block">{counts.inProgress}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-sky-700 uppercase block">Awaiting Store</span>
          <span className="text-xl font-bold text-sky-700 font-mono tabular-nums mt-0.5 block">{counts.awaitingMerchant}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase block">Resolved</span>
          <span className="text-xl font-bold text-emerald-700 font-mono tabular-nums mt-0.5 block">{counts.resolved}</span>
        </div>
        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-rose-700 uppercase block">Urgent Open</span>
          <span className="text-xl font-bold text-rose-700 font-mono tabular-nums mt-0.5 block">{counts.urgent}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ticket ID, tenant, admin name/email, or subject..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={tenantFilter}
              onChange={(e) => setTenantFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            >
              <option value="all">All Merchant Tenants</option>
              {uniqueTenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.id})</option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
          {(['all', 'open', 'in_progress', 'awaiting_merchant', 'resolved', 'closed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'All' : st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Main Queue + Inspector */}
      {isLoading && tickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <RefreshCw className="w-7 h-7 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Loading cross-tenant admin support tickets...</p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <LifeBuoy className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-sm font-bold text-slate-700">No Admin Support Tickets Found</h4>
          <p className="text-xs text-slate-400">
            Store Admin support requests and platform inquiries across all merchant stores will appear here.
          </p>
        </div>
      ) : (
        <SuperAdminTicketWorkspace
          filteredTickets={filteredTickets}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          selectedTicket={selectedTicket}
          editStatus={editStatus}
          setEditStatus={setEditStatus}
          editPriority={editPriority}
          setEditPriority={setEditPriority}
          replyText={replyText}
          setReplyText={setReplyText}
          internalNotes={internalNotes}
          setInternalNotes={setInternalNotes}
          isSaving={isSaving}
          onSaveTicketUpdates={handleSaveTicketUpdates}
        />
      )}
        </>
      )}
    </div>
  );
}
