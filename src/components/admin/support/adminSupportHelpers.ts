import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';

export function getAdminSupportHeaders(): Record<string, string> {
  let token = '';
  try {
    token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
  } catch {}
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export function getTicketStatusMeta(status: string, tr: (key: string, fallback: string) => string) {
  switch (status) {
    case 'awaiting_merchant':
      return {
        label: tr('ticket_status_superadmin_replied', 'Platform Support Replied'),
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        icon: CheckCircle2
      };
    case 'in_progress':
      return {
        label: tr('inq_status_in_progress', 'In Progress'),
        cls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        icon: Clock
      };
    case 'resolved':
      return {
        label: tr('ticket_status_resolved', 'Resolved'),
        cls: 'bg-teal-50 text-teal-800 border-teal-200',
        icon: CheckCircle2
      };
    case 'closed':
      return {
        label: tr('ticket_status_closed', 'Closed'),
        cls: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: CheckCircle2
      };
    default:
      return {
        label: tr('ticket_status_open', 'Open'),
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: AlertCircle
      };
  }
}

export function getSupportCategoryOptions(tr: (key: string, fallback: string) => string) {
  return [
    { value: 'technical', label: tr('support_cat_technical', 'Technical / Platform Issue') },
    { value: 'billing', label: tr('support_cat_billing', 'Billing, Plan & Quotas') },
    { value: 'account', label: tr('support_cat_account', 'Account & Access Control') },
    { value: 'onboarding', label: tr('support_cat_onboarding', 'Onboarding & Store Setup') },
    { value: 'integration', label: tr('support_cat_integration', 'Payment / Courier Integration') },
    { value: 'feature_request', label: tr('support_cat_feature_request', 'Feature Request') },
    { value: 'security', label: tr('support_cat_security', 'Security & Compliance') },
    { value: 'general', label: tr('support_cat_general', 'General Platform Inquiry') }
  ];
}

export function getSupportPriorityLabel(p: string | undefined, tr: (key: string, fallback: string) => string) {
  if (p === 'urgent') return tr('priority_urgent', 'Urgent');
  if (p === 'high') return tr('priority_high', 'High');
  if (p === 'low') return tr('priority_low', 'Low');
  return tr('priority_normal', 'Normal');
}
