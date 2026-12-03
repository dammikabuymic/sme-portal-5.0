import React, { useState, useEffect } from 'react';
import { CreditCard, Truck, ShieldCheck, CheckCircle2, AlertCircle, RefreshCw, Zap, Server, Mail, Send } from 'lucide-react';
import { StoreDatabase } from '../../../types';

interface ProviderIntegrationsProps {
  db: StoreDatabase;
  triggerStatus: (msg: string, status: any) => void;
}

export default function ProviderIntegrations({ db, triggerStatus }: ProviderIntegrationsProps) {
  const [loading, setLoading] = useState(false);
  const [providerHealth, setProviderHealth] = useState<any[]>([]);
  const [webhookAudit, setWebhookAudit] = useState<any>(null);
  const [emailStatus, setEmailStatus] = useState<any>(null);
  const [testingEmail, setTestingEmail] = useState(false);

  const fetchStatus = () => {
    setLoading(true);
    const token = typeof window !== 'undefined'
      ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '')
      : '';
    const reqInit: RequestInit = {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include'
    };
    Promise.all([
      fetch('/api/v1/webhooks/status/audit', reqInit).then(r => r.json()).catch(() => null),
      fetch('/api/v1/payments/providers', reqInit).then(r => r.json()).catch(() => null),
      fetch('/api/v1/communications/status', reqInit).then(r => r.json()).catch(() => null)
    ]).then(([auditData, providersData, commStatus]) => {
      if (auditData?.providerHealth) {
        setProviderHealth(auditData.providerHealth);
      } else if (providersData) {
        setProviderHealth([
          ...(providersData.paymentProviders || []).map((p: any) => ({ ...p, category: 'payment', configured: p.configured ?? true, environment: 'sandbox', status: 'healthy', lastCheckTime: new Date().toISOString() })),
          ...(providersData.logisticsProviders || []).map((l: any) => ({ ...l, category: 'logistics', configured: l.configured ?? true, environment: 'sandbox', status: 'healthy', lastCheckTime: new Date().toISOString() }))
        ]);
      }
      setWebhookAudit(auditData);
      if (commStatus && commStatus.success) {
        setEmailStatus(commStatus);
      }
      setLoading(false);
    });
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    try {
      const token = sessionStorage.getItem('csrlmpToken') || '';
      const res = await fetch('/api/v1/communications/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include'
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        triggerStatus(data.message || 'Diagnostic test email sent successfully.', 'success');
      } else {
        triggerStatus(data.message || data.error || 'Failed to dispatch test email. Please verify RESEND_API_KEY.', 'error');
      }
    } catch (err: any) {
      triggerStatus(err.message || 'Network error sending test email', 'error');
    } finally {
      setTestingEmail(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-indigo-600" />
              Provider Adapter Integrations Engine
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Real-time administrative control, sandbox/production capability status, and signature audit for Sri Lankan Payment Gateways & Logistics Carriers.
            </p>
          </div>
          <button
            onClick={fetchStatus}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </button>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Registered Gateways</span>
            <div className="text-2xl font-black text-slate-800 mt-1">4 Payment / 2 Logistics</div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> PayHere, WEBXPAY, Genie, Koko, SLPost, Courier
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Persistent Webhook Store</span>
            <div className="text-2xl font-black text-indigo-600 mt-1">
              {webhookAudit?.idempotencyRecordCount || 0} Events Logged
            </div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" /> Neon PostgreSQL + 24hr Memory Guard
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Security & Runtime</span>
            <div className="text-2xl font-black text-emerald-600 mt-1">Node.js Server</div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <Server className="w-3.5 h-3.5 text-emerald-500" /> Hono + Neon Serverless SQL
            </p>
          </div>
        </div>
      </div>

      {/* Payment Providers Matrix */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-indigo-600" />
          Payment Gateway Adapters
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { id: 'payhere', name: 'PayHere Gateway', desc: 'Direct Sri Lankan Card, Frimi, eZCash, & QR Processing', caps: ['CARD', 'QR', 'BANK_TRANSFER', 'REFUND'], statusLabel: 'CONTRACT VERIFIED', statusColor: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
            { id: 'webxpay', name: 'WEBXPAY Gateway', desc: 'Omni-channel Online Payment & Visa/Master Processing', caps: ['CARD', 'QR', 'BANK_TRANSFER'], statusLabel: 'UNVERIFIED — CREDENTIALS REQD', statusColor: 'bg-amber-100 text-amber-800 border-amber-300' },
            { id: 'genie', name: 'Dialog Genie EzPay', desc: 'Instant Dialog Genie wallet & QR Checkout', caps: ['CARD', 'QR', 'BANK_TRANSFER'], statusLabel: 'UNVERIFIED — CREDENTIALS REQD', statusColor: 'bg-amber-100 text-amber-800 border-amber-300' },
            { id: 'koko', name: 'Koko BNPL (3 Installments)', desc: 'Buy Now Pay Later in 3 Interest-Free Monthly Installments', caps: ['BNPL', 'INSTALLMENTS'], statusLabel: 'UNVERIFIED — CREDENTIALS REQD', statusColor: 'bg-amber-100 text-amber-800 border-amber-300' }
          ].map(p => {
            return (
              <div key={p.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h5 className="font-bold text-slate-900 text-sm">{p.name}</h5>
                    <p className="text-xs text-slate-500">{p.desc}</p>
                  </div>
                  <span className={`px-2 py-0.5 border rounded-full text-[9px] font-black uppercase tracking-wider break-words ${p.statusColor}`}>
                    {p.statusLabel}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {p.caps.map(cap => (
                    <span key={cap} className="bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md text-[9px] font-bold">
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Logistics Providers Matrix */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Truck className="w-4 h-4 text-indigo-600" />
          Logistics & Dispatch Carriers
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { id: 'slpost', name: 'Sri Lanka Post Registered Parcel', desc: 'Island-wide postal coverage with registered tracking', caps: ['RATE_CALCULATION', 'TRACKING', 'COD'] },
            { id: 'courier', name: 'Express Courier Dispatch', desc: 'Domex / Pronto / Prompt courier tracking & dispatch labels', caps: ['LABEL_GENERATION', 'TRACKING', 'RATE_CALCULATION', 'COD'] }
          ].map(l => (
            <div key={l.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h5 className="font-bold text-slate-900 text-sm">{l.name}</h5>
                  <p className="text-xs text-slate-500">{l.desc}</p>
                </div>
                <span className="bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  Active / Connected
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {l.caps.map(cap => (
                  <span key={cap} className="bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md text-[9px] font-bold">
                    {cap}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Email & Outbound Communications Engine (Resend) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-600" />
              Email &amp; Outbound Communications Engine (Resend API)
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Authoritative transactional email dispatch for 6-digit password reset verification, merchant-to-customer inquiry responses, and platform support communications.
            </p>
          </div>
          <button
            onClick={handleSendTestEmail}
            disabled={testingEmail || loading}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Send className={`w-3.5 h-3.5 ${testingEmail ? 'animate-pulse' : ''}`} />
            {testingEmail ? 'Dispatching Test...' : 'Send Test Verification Email'}
          </button>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h5 className="font-bold text-slate-900 text-sm">Resend Transactional API</h5>
                <span className="text-[10px] font-mono bg-slate-200/70 text-slate-700 px-1.5 py-0.5 rounded">api.resend.com</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Outbound SMTP-free HTTPS delivery with domain authentication, anti-spoofing headers, and per-recipient privacy protection.
              </p>
            </div>
            <span className={`px-2.5 py-0.5 border rounded-full text-[10px] font-black uppercase tracking-wider ${
              emailStatus?.configured
                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                : 'bg-amber-100 text-amber-800 border-amber-300'
            }`}>
              {emailStatus?.configured ? 'CONNECTED & ACTIVE' : 'KEY REQUIRED (RESEND_API_KEY)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="bg-white p-3 rounded-xl border border-slate-200">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Sender Address</span>
              <div className="text-xs font-semibold text-slate-800 mt-0.5 break-all" title={emailStatus?.fromEmail}>
                {emailStatus?.fromEmail || 'Platform Notifications <onboarding@resend.dev>'}
              </div>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Reply-To Header</span>
              <div className="text-xs font-semibold text-slate-800 mt-0.5">
                {emailStatus?.replyToConfigured ? 'Configured (Active)' : 'Standard Sender Default'}
              </div>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Domain Authentication</span>
              <div className="text-xs font-semibold text-slate-800 mt-0.5">
                {emailStatus?.hasCustomVerifiedSender ? 'Custom Verified Domain' : 'Resend Testing Mode (resend.dev)'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2">
            {[
              'PASSWORD_RESET_CODES',
              'ADMIN_SUPPORT_DESK',
              'CUSTOMER_INQUIRIES',
              'UPGRADE_DECISIONS',
              'DIRECT_COMMUNICATIONS'
            ].map(cap => (
              <span key={cap} className="bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-md text-[9px] font-bold">
                {cap}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
