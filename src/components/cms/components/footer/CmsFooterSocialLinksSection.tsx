import React, { useState, useEffect } from 'react';
import { Info, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';

interface CmsFooterSocialLinksSectionProps {
  db: StoreDatabase;
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterSocialLinksSection: React.FC<CmsFooterSocialLinksSectionProps> = ({
  db,
  onSave,
  isSaving = false
}) => {
  const [socialFb, setSocialFb] = useState(() => db.config.socialFb || '');
  const [socialIg, setSocialIg] = useState(() => db.config.socialIg || '');
  const [socialYt, setSocialYt] = useState(() => db.config.socialYt || '');
  const [socialTwitter, setSocialTwitter] = useState(() => db.config.socialTwitter || '');
  const [socialWhatsapp, setSocialWhatsapp] = useState(() => db.config.socialWhatsapp || '');
  const [socialSaved, setSocialSaved] = useState(false);

  useEffect(() => {
    setSocialFb(db.config.socialFb || '');
    setSocialIg(db.config.socialIg || '');
    setSocialYt(db.config.socialYt || '');
    setSocialTwitter(db.config.socialTwitter || '');
    setSocialWhatsapp(db.config.socialWhatsapp || '');
  }, [db.config.socialFb, db.config.socialIg, db.config.socialYt, db.config.socialTwitter, db.config.socialWhatsapp]);

  const handleSaveSocialLinks = async () => {
    await onSave({
      socialFb: socialFb.trim(),
      socialIg: socialIg.trim(),
      socialYt: socialYt.trim(),
      socialTwitter: socialTwitter.trim(),
      socialWhatsapp: socialWhatsapp.trim()
    });
    setSocialSaved(true);
    setTimeout(() => setSocialSaved(false), 3000);
  };

  return (
    <div className="space-y-4 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
        <div>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Public Social Media Profiles
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            URLs displayed as social icons in the storefront footer.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {socialSaved && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveSocialLinks}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Social Links</span>
          </button>
        </div>
      </div>

      <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Public Storefront Profile Links Only:</span>
          <p className="text-[11px] text-amber-800/90 mt-0.5 leading-relaxed">
            These URLs link storefront visitors to your public social media profiles. Note: Automated cross-posting or social publishing requires authenticated third-party OAuth provider integrations, which are currently unconfigured on this installation. No automated posting is active.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Facebook URL</label>
          <input
            type="text"
            value={socialFb}
            onChange={(e) => setSocialFb(e.target.value)}
            placeholder="https://facebook.com/your-brand"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900"
          />
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Instagram URL</label>
          <input
            type="text"
            value={socialIg}
            onChange={(e) => setSocialIg(e.target.value)}
            placeholder="https://instagram.com/your-brand"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900"
          />
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">YouTube URL</label>
          <input
            type="text"
            value={socialYt}
            onChange={(e) => setSocialYt(e.target.value)}
            placeholder="https://youtube.com/your-brand"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900"
          />
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">X / Twitter URL</label>
          <input
            type="text"
            value={socialTwitter}
            onChange={(e) => setSocialTwitter(e.target.value)}
            placeholder="https://x.com/your-brand"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900"
          />
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5 sm:col-span-2">
          <label className="block text-xs font-bold text-slate-700">WhatsApp Number or Direct Chat URL</label>
          <input
            type="text"
            value={socialWhatsapp}
            onChange={(e) => setSocialWhatsapp(e.target.value)}
            placeholder="+94771234567 or https://wa.me/94771234567"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-900"
          />
        </div>
      </div>
    </div>
  );
};
