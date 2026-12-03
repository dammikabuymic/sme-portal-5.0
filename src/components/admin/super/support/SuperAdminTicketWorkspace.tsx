import React from 'react';
import {
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  Check,
  Building2,
  RefreshCw
} from 'lucide-react';
import { AdminSupportTicket } from '../../../../types';

function getStatusDisplay(status: string) {
  switch (status) {
    case 'in_progress':
      return {
        label: 'In Progress',
        cls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        icon: Clock
      };
    case 'awaiting_merchant':
      return {
        label: 'Awaiting Merchant',
        cls: 'bg-sky-50 text-sky-800 border-sky-200',
        icon: Clock
      };
    case 'resolved':
      return {
        label: 'Resolved',
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        icon: CheckCircle2
      };
    case 'closed':
      return {
        label: 'Closed',
        cls: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: CheckCircle2
      };
    default:
      return {
        label: 'Open',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: AlertCircle
      };
  }
}

interface SuperAdminTicketWorkspaceProps {
  filteredTickets: AdminSupportTicket[];
  selectedId: string | null;
  setSelectedId: (id: string) => void;
  selectedTicket: AdminSupportTicket | null;
  editStatus: string;
  setEditStatus: (val: string) => void;
  editPriority: string;
  setEditPriority: (val: string) => void;
  replyText: string;
  setReplyText: (val: string) => void;
  internalNotes: string;
  setInternalNotes: (val: string) => void;
  isSaving: boolean;
  onSaveTicketUpdates: () => void;
}

export const SuperAdminTicketWorkspace: React.FC<SuperAdminTicketWorkspaceProps> = ({
  filteredTickets,
  selectedId,
  setSelectedId,
  selectedTicket,
  editStatus,
  setEditStatus,
  editPriority,
  setEditPriority,
  replyText,
  setReplyText,
  internalNotes,
  setInternalNotes,
  isSaving,
  onSaveTicketUpdates
}) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    {/* Ticket Queue */}
    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
      {filteredTickets.map((t) => {
        const isSelected = t.id === selectedId;
        const statusMeta = getStatusDisplay(t.status);
        const StatusIcon = statusMeta.icon;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setSelectedId(t.id)}
            className={`w-full p-4 text-left transition-colors border-0 cursor-pointer block ${
              isSelected ? 'bg-indigo-50/70' : 'bg-white hover:bg-slate-50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums break-all">
                {t.id}
              </span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-normal sm:whitespace-nowrap ${statusMeta.cls}`}>
                <StatusIcon className="w-3 h-3 shrink-0" />
                <span>{statusMeta.label}</span>
              </span>
            </div>
            <p className="text-xs font-bold text-slate-900 break-words">{t.subject}</p>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 mt-1">
              <span className="font-semibold text-slate-700">{t.tenantName || t.tenantId}</span>
              <span>·</span>
              <span>{t.adminName}</span>
              <span>·</span>
              <span className={`capitalize ${t.priority === 'urgent' || t.priority === 'high' ? 'text-rose-600 font-semibold' : ''}`}>
                {t.priority}
              </span>
            </div>
          </button>
        );
      })}
    </div>

    {/* Ticket Inspector */}
    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      {selectedTicket ? (
        <>
          <div className="border-b border-slate-100 pb-4 space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
              <span className="font-mono font-semibold text-slate-700 tabular-nums">{selectedTicket.id}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                <Building2 className="w-3 h-3" />
                {selectedTicket.tenantName || selectedTicket.tenantId} ({selectedTicket.tenantId})
              </span>
              <span>·</span>
              <span className="capitalize">{selectedTicket.category.replace('_', ' ')}</span>
            </div>
            <h4 className="text-base font-bold text-slate-900">{selectedTicket.subject}</h4>
            <p className="text-[11px] text-slate-500">
              Submitted by <strong className="text-slate-800">{selectedTicket.adminName}</strong> ({selectedTicket.adminEmail})
              {' · '}
              <span className="font-mono tabular-nums">
                {selectedTicket.createdAt ? new Date(selectedTicket.createdAt).toLocaleString() : ''}
              </span>
            </p>
          </div>

          {/* Thread */}
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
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
                      {isSuperAdmin ? `${msg.senderName || 'Super Admin'} (You)` : `${msg.senderName} (Store Admin)`}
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

          {/* Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Ticket Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="awaiting_merchant">Awaiting Merchant</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">Priority</label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
              Reply to Store Admin
            </label>
            <textarea
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write instructions, resolution details, or follow-up questions for the Store Admin..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">
              Internal Super Admin Notes (Hidden from Store Admins)
            </label>
            <input
              type="text"
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Private engineering / escalation notes..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveTicketUpdates}
              id="superadmin-support-save-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-50"
            >
              {isSaving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : replyText.trim() ? (
                <Send className="w-3.5 h-3.5" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>{isSaving ? 'Saving...' : replyText.trim() ? 'Send Reply & Save' : 'Save Updates'}</span>
            </button>
          </div>
        </>
      ) : (
        <div className="py-12 text-center text-xs text-slate-400">
          Select an Admin ticket on the left to inspect and respond.
        </div>
      )}
    </div>
  </div>
);
