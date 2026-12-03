import React, { useState } from 'react';
import { Link as LinkIcon, Plus, ExternalLink } from 'lucide-react';
import { generateRawUuid } from '../../../../utils/idGenerator';

interface ExternalLinksSectionProps {
  onAddExternalLink: (url: string, name: string) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  t?: (key: string) => string;
}

export function ExternalLinksSection({ onAddExternalLink, triggerStatus, t = (k: string) => k }: ExternalLinksSectionProps) {
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      triggerStatus(t('cld_ext_url_required'), 'error');
      return;
    }
    onAddExternalLink(url.trim(), name.trim() || `External_Link_${generateRawUuid().split('-')[0]}`);
    setUrl('');
    setName('');
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs max-w-2xl">
      <div className="flex items-center gap-2 mb-4">
        <LinkIcon className="w-5 h-5 text-purple-600" />
        <h3 className="text-base font-black text-slate-800">{t('cld_ext_title')}</h3>
      </div>
      <p className="text-xs text-slate-500 mb-6">{t('cld_ext_desc')}</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_ext_display_name')}</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('cld_ext_display_name_ph')}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">{t('cld_ext_image_url')}</label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://images.example.com/photo.jpg"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition border-0 cursor-pointer flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> {t('cld_ext_register_btn')}
        </button>
      </form>
    </div>
  );
}
