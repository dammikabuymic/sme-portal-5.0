import React from 'react';
import { ReturnRequest } from '../../../types';

export const ReturnStatusBadge: React.FC<{ status: ReturnRequest['status']; t?: (key: string) => string }> = ({ status, t }) => {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  switch (status) {
    case 'requested':
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">{tr('rma_status_requested', 'Requested')}</span>;
    case 'under_review':
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">{tr('rma_status_under_review', 'Under Review')}</span>;
    case 'approved':
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">{tr('rma_status_approved', 'Approved')}</span>;
    case 'goods_received':
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">{tr('rma_status_goods_received', 'Goods Received')}</span>;
    case 'refund_completed':
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">{tr('rma_status_refund_completed', 'Refund Completed')}</span>;
    case 'rejected':
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">{tr('rma_status_rejected', 'Rejected')}</span>;
    default:
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">{status}</span>;
  }
};
