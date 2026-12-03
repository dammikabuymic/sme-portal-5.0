import React, { useState, useEffect, useMemo } from 'react';
import { Mail, Send, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { RecipientAudienceSelector, RecipientItem } from './RecipientAudienceSelector';

interface DirectCommunicationsPanelProps {
  mode: 'superadmin' | 'admin';
  triggerStatus: (msg: string, type: 'success' | 'error') => void;
  contextTitle?: string;
}

function getAuthHeaders(): Record<string, string> {
  let token = '';
  try {
    token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
  } catch {}
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export const DirectCommunicationsPanel: React.FC<DirectCommunicationsPanelProps> = ({
  mode,
  triggerStatus,
  contextTitle
}) => {
  const isSuperAdmin = mode === 'superadmin';

  const [providerStatus, setProviderStatus] = useState<{
    configured: boolean;
    fromEmail: string;
    hasCustomVerifiedSender: boolean;
  } | null>(null);
  const [merchants, setMerchants] = useState<RecipientItem[]>([]);
  const [customers, setCustomers] = useState<RecipientItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [target, setTarget] = useState<'all_merchants' | 'all_customers' | 'custom'>(
    isSuperAdmin ? 'all_merchants' : 'custom'
  );
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [customEmailsInput, setCustomEmailsInput] = useState('');
  const [category, setCategory] = useState('announcement');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [lastDispatchSummary, setLastDispatchSummary] = useState<string | null>(null);

  const loadMetadata = async () => {
    setLoadingData(true);
    try {
      const [statusRes, recRes] = await Promise.all([
        fetch('/api/v1/communications/status', { headers: getAuthHeaders(), credentials: 'include' })
          .then((r) => r.json())
          .catch(() => null),
        fetch('/api/v1/communications/recipients', { headers: getAuthHeaders(), credentials: 'include' })
          .then((r) => r.json())
          .catch(() => null)
      ]);
      if (statusRes?.success) {
        setProviderStatus({
          configured: Boolean(statusRes.configured),
          fromEmail: String(statusRes.fromEmail || 'Not configured'),
          hasCustomVerifiedSender: Boolean(statusRes.hasCustomVerifiedSender)
        });
      }
      if (recRes?.success) {
        setMerchants(Array.isArray(recRes.merchants) ? recRes.merchants : []);
        setCustomers(Array.isArray(recRes.customers) ? recRes.customers : []);
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadMetadata();
  }, []);

  const parsedCustomEmails = useMemo(() => {
    const manual = customEmailsInput
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
    const combined = new Set<string>([...selectedEmails, ...manual]);
    return Array.from(combined);
  }, [customEmailsInput, selectedEmails]);

  const estimatedRecipientCount = useMemo(() => {
    if (target === 'all_merchants') return merchants.length;
    if (target === 'all_customers') return customers.length;
    return parsedCustomEmails.length;
  }, [target, merchants.length, customers.length, parsedCustomEmails.length]);

  const toggleRecipientEmail = (email: string) => {
    const normalized = email.toLowerCase();
    setSelectedEmails((prev) =>
      prev.includes(normalized) ? prev.filter((e) => e !== normalized) : [...prev, normalized]
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || subject.trim().length < 3) {
      triggerStatus('Please enter a subject of at least 3 characters.', 'error');
      return;
    }
    if (!message.trim() || message.trim().length < 5) {
      triggerStatus('Please enter a message of at least 5 characters.', 'error');
      return;
    }
    if (target === 'custom' && parsedCustomEmails.length === 0) {
      triggerStatus('Select at least one recipient or enter a valid email address.', 'error');
      return;
    }

    const directoryLookup = new Map<string, string | undefined>();
    for (const m of merchants) directoryLookup.set(m.email.toLowerCase(), m.name);
    for (const c of customers) directoryLookup.set(c.email.toLowerCase(), c.name);

    setSending(true);
    setLastDispatchSummary(null);
    try {
      const payload: Record<string, any> = {
        target,
        subject: subject.trim(),
        message: message.trim(),
        category,
        contextTitle: contextTitle || (isSuperAdmin ? 'Platform Operations' : 'Store Communications')
      };

      if (target === 'custom') {
        payload.recipients = parsedCustomEmails.map((em) => ({
          email: em,
          name: directoryLookup.get(em)
        }));
      }

      const res = await fetch('/api/v1/communications/send', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || `Dispatch failed (HTTP ${res.status})`);
      }

      const summary = `Delivered to ${data.deliveredCount || estimatedRecipientCount} recipient(s) via Resend.`;
      setLastDispatchSummary(summary);
      triggerStatus(summary, 'success');
      setSubject('');
      setMessage('');
      setSelectedEmails([]);
      setCustomEmailsInput('');
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to dispatch communication.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSendTest = async () => {
    setSendingTest(true);
    try {
      const res = await fetch('/api/v1/communications/test', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({})
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to dispatch test verification email.');
      }
      triggerStatus(data.message || 'Verification test email dispatched.', 'success');
    } catch (err: any) {
      triggerStatus(err.message || 'Failed to send test email.', 'error');
    } finally {
      setSendingTest(false);
    }
  };

  const directoryList = isSuperAdmin ? [...merchants, ...customers] : customers;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 text-left font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-4 h-4 text-emerald-700" />
            <span>
              {isSuperAdmin
                ? 'Platform Direct Communications (Resend)'
                : 'Direct Customer Communications (Resend)'}
            </span>
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span className="inline-flex items-center gap-1">
              {providerStatus?.configured ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-medium">Resend Connected</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-amber-700 font-medium">RESEND_API_KEY Required</span>
                </>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>Sender: {providerStatus?.fromEmail || 'Checking...'}</span>
            <span aria-hidden="true">·</span>
            <span>Individual private delivery</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadMetadata}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleSendTest}
            disabled={sendingTest || loadingData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>{sendingTest ? 'Sending Test...' : 'Send Test Email'}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSend} className="space-y-4">
        <RecipientAudienceSelector
          isSuperAdmin={isSuperAdmin}
          target={target}
          setTarget={setTarget}
          merchantsCount={merchants.length}
          customersCount={customers.length}
          customEmailsInput={customEmailsInput}
          setCustomEmailsInput={setCustomEmailsInput}
          directoryList={directoryList}
          selectedEmails={selectedEmails}
          toggleRecipientEmail={toggleRecipientEmail}
        />

        {/* Category & Subject */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">Message Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="announcement">Announcement</option>
              <option value="account_update">Account &amp; Security Notice</option>
              <option value="support_followup">Support Follow-up</option>
              {isSuperAdmin ? (
                <option value="maintenance">Scheduled Maintenance</option>
              ) : (
                <option value="promotion">Store Update &amp; Offers</option>
              )}
            </select>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">Email Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Important update regarding your account or order"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* Message Body */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 block">Message Body</label>
          <textarea
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your message here. Each recipient receives an individualized email with no shared CC/BCC exposure."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        {lastDispatchSummary && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{lastDispatchSummary}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Target count: {estimatedRecipientCount} recipient(s)
          </span>

          <button
            type="submit"
            disabled={sending || estimatedRecipientCount === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl transition cursor-pointer border-0 whitespace-normal sm:whitespace-nowrap text-left disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>{sending ? 'Dispatching via Resend...' : 'Send Direct Email'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
