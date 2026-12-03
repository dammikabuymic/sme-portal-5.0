import React from 'react';
import { Send, Eye } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { getLocal } from '../cmsHomeHelpers';

interface NewsletterCampaignFormProps {
  db: StoreDatabase;
  subject: string;
  setSubject: (val: string) => void;
  content: string;
  setContent: (val: string) => void;
  recipientGroup: 'all' | 'customers';
  setRecipientGroup: (val: 'all' | 'customers') => void;
  isPreviewOpen: boolean;
  setIsPreviewOpen: (val: boolean) => void;
  isSending: boolean;
  activeSubscribersCount: number;
  onSubmit: (e: React.FormEvent) => void;
}

export const NewsletterCampaignForm: React.FC<NewsletterCampaignFormProps> = ({
  db,
  subject,
  setSubject,
  content,
  setContent,
  recipientGroup,
  setRecipientGroup,
  isPreviewOpen,
  setIsPreviewOpen,
  isSending,
  activeSubscribersCount,
  onSubmit
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Email Subject Line <span className="text-rose-500">*</span></label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Exclusive New Arrivals & Seasonal Collection Preview"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Target Recipient Group</label>
          <select
            value={recipientGroup}
            onChange={(e) => setRecipientGroup(e.target.value as any)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="all">All Active Subscribers ({activeSubscribersCount})</option>
            <option value="customers">Registered Store Customers ({db.customers?.length || 0})</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-bold text-slate-700">Email Message Content (HTML or Plain Text) <span className="text-rose-500">*</span></label>
          <button
            type="button"
            onClick={() => setIsPreviewOpen(!isPreviewOpen)}
            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 border-0 bg-transparent cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isPreviewOpen ? 'Hide Preview' : 'Preview Email'}</span>
          </button>
        </div>
        <textarea
          rows={6}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Greetings! We are pleased to announce our latest premium collections..."
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      {isPreviewOpen && (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Campaign Preview</span>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <h4 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-2">{subject || 'No Subject Provided'}</h4>
            <div className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
              {content || 'Email body content will appear here.'}
            </div>
            <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400">
              You are receiving this email as an opted-in subscriber of {getLocal(db.config.title, 'en') || 'the store'}. Unsubscribe link is automatically included.
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="text-[11px] text-slate-500">
          Active recipients in selected group: <strong>{recipientGroup === 'customers' ? (db.customers?.length || 0) : activeSubscribersCount}</strong>
        </div>

        <button
          type="submit"
          disabled={isSending}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-2 shadow-xs disabled:opacity-50"
        >
          {isSending ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Dispatch Campaign</span>
        </button>
      </div>
    </form>
  );
};
