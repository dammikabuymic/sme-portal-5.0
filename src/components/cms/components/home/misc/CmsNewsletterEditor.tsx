import React, { useState, useEffect } from 'react';
import { Mail, Users, ShieldAlert, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { getLocal, handleTextChange } from '../cmsHomeHelpers';
import { ConfigService } from '../../../../../services/configService';
import { NewsletterCampaignForm } from './NewsletterCampaignForm';
import { NewsletterSubscribersTable } from './NewsletterSubscribersTable';

interface CmsNewsletterEditorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export const CmsNewsletterEditor: React.FC<CmsNewsletterEditorProps> = ({
  db,
  onSaveDb
}) => {
  const [subscribers, setSubscribers] = useState<any[]>(() => db.config.newsletterSubscribers || []);
  const [activeTab, setActiveTab] = useState<'settings' | 'campaign' | 'subscribers'>('settings');

  // Campaign Composer State
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [recipientGroup, setRecipientGroup] = useState<'all' | 'customers'>('all');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ type: 'success' | 'error' | 'blocked'; message: string } | null>(null);

  // Settings Save State
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchSubscribers = async () => {
    try {
      const token = sessionStorage.getItem('csrlmpToken');
      const res = await fetch('/api/v1/newsletter/subscribers', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include'
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.subscribers)) {
        setSubscribers(data.subscribers);
      }
    } catch {}
  };

  useEffect(() => {
    fetchSubscribers();
  }, []);

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    setSettingsStatus(null);
    try {
      const updateData = {
        newsletterDiscountBadge: db.config.newsletterDiscountBadge,
        newsletterTitle: db.config.newsletterTitle,
        newsletterSubtitle: db.config.newsletterSubtitle,
        newsletterTag: db.config.newsletterTag,
        newsletterWelcome: db.config.newsletterWelcome
      };
      await ConfigService.saveStoreConfig(updateData);
      setSettingsStatus({ type: 'success', message: 'Newsletter box settings saved successfully!' });
      setTimeout(() => setSettingsStatus(null), 3500);
    } catch (err: any) {
      setSettingsStatus({ type: 'error', message: 'Failed to save settings: ' + err.message });
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !content.trim()) {
      setSendResult({ type: 'error', message: 'Subject and email content are required.' });
      return;
    }

    setIsSending(true);
    setSendResult(null);

    try {
      const token = sessionStorage.getItem('csrlmpToken');
      const res = await fetch('/api/v1/newsletter/campaigns/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({
          subject: subject.trim(),
          content: content.trim(),
          group: recipientGroup
        })
      });

      const data = await res.json();

      if (res.status === 535 || res.status === 503 || data.error === 'EMAIL_PROVIDER_UNCONFIGURED') {
        setSendResult({
          type: 'blocked',
          message: 'BLOCKED: Outbound email service provider (SMTP/API) is not configured on this installation. Campaign has been recorded safely as a draft, but no deliveries are claimed.'
        });
      } else if (res.ok && data.success) {
        setSendResult({
          type: 'success',
          message: data.message || 'Newsletter campaign dispatched successfully to confirmed recipients.'
        });
        setSubject('');
        setContent('');
      } else {
        setSendResult({
          type: 'error',
          message: data.message || data.error || 'Failed to dispatch campaign.'
        });
      }
    } catch (err: any) {
      setSendResult({ type: 'error', message: 'Communication error: ' + err.message });
    } finally {
      setIsSending(false);
    }
  };

  const handleSuppressEmail = async (email: string) => {
    if (!window.confirm(`Add ${email} to the suppression list? They will no longer receive any emails.`)) return;
    try {
      const token = sessionStorage.getItem('csrlmpToken');
      const res = await fetch('/api/v1/newsletter/suppress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({ email })
      });
      if (res.ok) {
        fetchSubscribers();
      }
    } catch {}
  };

  const activeSubscribers = subscribers.filter(s => s.status === 'active');
  const unsubscribedCount = subscribers.filter(s => s.status === 'unsubscribed').length;
  const suppressedCount = subscribers.filter(s => s.status === 'suppressed').length;

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 text-left font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <Mail className="w-4 h-4 text-indigo-600" />
            <span>Newsletter Management & Campaign Center</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Manage subscriber lists, lead capture boxes, and compose broadcast campaigns.</p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer border-0 ${
              activeTab === 'settings' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Lead Box Setup
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('campaign')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer border-0 ${
              activeTab === 'campaign' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Compose Campaign
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('subscribers')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer border-0 flex items-center gap-1.5 ${
              activeTab === 'subscribers' ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Subscribers ({activeSubscribers.length})</span>
          </button>
        </div>
      </div>

      {settingsStatus && (
        <div className={`p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
          settingsStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {settingsStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
          <span>{settingsStatus.message}</span>
        </div>
      )}

      {sendResult && (
        <div className={`p-4 rounded-2xl flex items-start gap-3 text-xs ${
          sendResult.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : sendResult.type === 'blocked'
            ? 'bg-amber-50 text-amber-900 border border-amber-300'
            : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {sendResult.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
          {sendResult.type === 'blocked' && <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />}
          {sendResult.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
          <div className="flex-1">
            <p className="font-semibold">{sendResult.message}</p>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Storefront Lead Capture Copy</span>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSavingSettings}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isSavingSettings ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save Lead Box Copy</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
              <label className="text-xs font-bold text-slate-700">Pill Badge Tag</label>
              <input
                type="text"
                value={getLocal(db.config.newsletterDiscountBadge, 'en')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'newsletterDiscountBadge', 'en', e.target.value)}
                placeholder="e.g. GET 10% OFF YOUR FIRST ORDER"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 p-4 bg-slate-50 rounded-2xl border border-slate-200/60">
              <label className="text-xs font-bold text-slate-700">Headline</label>
              <input
                type="text"
                value={getLocal(db.config.newsletterTitle, 'en')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'newsletterTitle', 'en', e.target.value)}
                placeholder="e.g. Join Our VIP Customer Circle"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">Subtitle / Value Proposition</label>
              <textarea
                rows={2}
                value={getLocal(db.config.newsletterSubtitle, 'en')}
                onChange={(e) => handleTextChange(db, onSaveDb, 'newsletterSubtitle', 'en', e.target.value)}
                placeholder="e.g. Receive private collection previews, insider updates, and exclusive subscriber promotions."
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'campaign' && (
        <NewsletterCampaignForm
          db={db}
          subject={subject}
          setSubject={setSubject}
          content={content}
          setContent={setContent}
          recipientGroup={recipientGroup}
          setRecipientGroup={setRecipientGroup}
          isPreviewOpen={isPreviewOpen}
          setIsPreviewOpen={setIsPreviewOpen}
          isSending={isSending}
          activeSubscribersCount={activeSubscribers.length}
          onSubmit={handleSendCampaign}
        />
      )}

      {activeTab === 'subscribers' && (
        <NewsletterSubscribersTable
          subscribers={subscribers}
          activeCount={activeSubscribers.length}
          unsubscribedCount={unsubscribedCount}
          suppressedCount={suppressedCount}
          onSuppressEmail={handleSuppressEmail}
        />
      )}
    </div>
  );
};
