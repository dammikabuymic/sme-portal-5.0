import React from 'react';
import { Clock, CheckCircle2, AlertCircle } from 'lucide-react';

export function getCustomerAuthHeaders(): Record<string, string> {
  let token = '';
  try {
    token = sessionStorage.getItem('customerToken') || sessionStorage.getItem('csrlmpToken') || '';
  } catch {}
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export function getStatusDisplay(
  status: string,
  tr: (key: string, fallback: string) => string
): { label: string; colorClass: string; icon: React.ElementType } {
  switch (status) {
    case 'replied':
      return {
        label: tr('inq_status_replied', 'Replied'),
        colorClass: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900',
        icon: CheckCircle2
      };
    case 'in_progress':
      return {
        label: tr('inq_status_in_progress', 'In Progress'),
        colorClass: 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-900',
        icon: Clock
      };
    case 'read':
      return {
        label: tr('inq_status_read_reviewed', 'Reviewed'),
        colorClass: 'text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-900',
        icon: Clock
      };
    case 'archived':
      return {
        label: tr('ticket_status_closed', 'Closed'),
        colorClass: 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
        icon: CheckCircle2
      };
    default:
      return {
        label: tr('status_awaiting_reply', 'Awaiting Reply'),
        colorClass: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900',
        icon: AlertCircle
      };
  }
}
