import React, { useState, useEffect } from 'react';
import { Save, Loader2, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLoc, setLoc } from './cmsFooterHelpers';
import { getIndustryFooterDefaults } from '../../../../utils/industry/industryFooterDefaults';

interface CmsFooterContactSectionProps {
  db: StoreDatabase;
  editLang: 'en' | 'si' | 'ta';
  onSave: (updatedConfig: any) => Promise<void> | void;
  isSaving?: boolean;
}

export const CmsFooterContactSection: React.FC<CmsFooterContactSectionProps> = ({
  db,
  editLang,
  onSave,
  isSaving = false
}) => {
  const defaults = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);

  const [contactState, setContactState] = useState({
    footerNewsletterTitle: db.config.footerNewsletterTitle || defaults.footerNewsletterTitle,
    footerPrivacyNote: db.config.footerPrivacyNote || defaults.footerPrivacyNote,
    footerNewsletterDesc: db.config.footerNewsletterDesc || defaults.footerNewsletterDesc,
    footerContactTitle: db.config.footerContactTitle || defaults.footerContactTitle,
    contactAddress: db.config.contactAddress || '',
    contactPhone: db.config.contactPhone || '',
    contactEmail: db.config.contactEmail || ''
  });
  const [contactChanged, setContactChanged] = useState(false);
  const [contactSaved, setContactSaved] = useState(false);

  useEffect(() => {
    const cur = getIndustryFooterDefaults(db.config?.industry, db.config?.title, db.config?.trustPillars);
    setContactState({
      footerNewsletterTitle: db.config.footerNewsletterTitle || cur.footerNewsletterTitle,
      footerPrivacyNote: db.config.footerPrivacyNote || cur.footerPrivacyNote,
      footerNewsletterDesc: db.config.footerNewsletterDesc || cur.footerNewsletterDesc,
      footerContactTitle: db.config.footerContactTitle || cur.footerContactTitle,
      contactAddress: db.config.contactAddress || '',
      contactPhone: db.config.contactPhone || '',
      contactEmail: db.config.contactEmail || ''
    });
    setContactChanged(false);
  }, [
    db.config.footerNewsletterTitle,
    db.config.footerPrivacyNote,
    db.config.footerNewsletterDesc,
    db.config.footerContactTitle,
    db.config.contactAddress,
    db.config.contactPhone,
    db.config.contactEmail,
    db.config.industry,
    db.config.title
  ]);

  const handleSaveContact = async () => {
    await onSave(contactState);
    setContactChanged(false);
    setContactSaved(true);
    setTimeout(() => setContactSaved(false), 3000);
  };

  return (
    <div className="space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
        <div>
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Newsletter &amp; Processing Office Info (Footer Column 4)</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Configure subscription prompt text and official physical desk details.</p>
        </div>

        <div className="flex items-center gap-2">
          {contactSaved && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveContact}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : contactChanged ? 'Save Changes' : 'Save Contact & Newsletter'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Newsletter Title ({editLang.toUpperCase()})</label>
          <input
            type="text"
            disabled={isSaving}
            value={getLoc(contactState.footerNewsletterTitle, editLang)}
            onChange={(e) => {
              setContactState(prev => ({ ...prev, footerNewsletterTitle: setLoc(prev.footerNewsletterTitle, e.target.value, editLang) }));
              setContactChanged(true);
            }}
            placeholder={getLoc(defaults.footerNewsletterTitle, editLang)}
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
          />
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Newsletter Privacy Note ({editLang.toUpperCase()})</label>
          <input
            type="text"
            disabled={isSaving}
            value={getLoc(contactState.footerPrivacyNote, editLang)}
            onChange={(e) => {
              setContactState(prev => ({ ...prev, footerPrivacyNote: setLoc(prev.footerPrivacyNote, e.target.value, editLang) }));
              setContactChanged(true);
            }}
            placeholder={getLoc(defaults.footerPrivacyNote, editLang)}
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
          />
        </div>
      </div>

      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
        <label className="block text-xs font-bold text-slate-700">Newsletter Description ({editLang.toUpperCase()})</label>
        <textarea
          rows={2}
          disabled={isSaving}
          value={getLoc(contactState.footerNewsletterDesc, editLang)}
          onChange={(e) => {
            setContactState(prev => ({ ...prev, footerNewsletterDesc: setLoc(prev.footerNewsletterDesc, e.target.value, editLang) }));
            setContactChanged(true);
          }}
          placeholder={getLoc(defaults.footerNewsletterDesc, editLang)}
          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
        />
      </div>

      <div className="pt-2 border-t border-slate-100">
        <h4 className="text-xs font-bold text-slate-800 mb-3">Business Office / Storefront Contact Info</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700">Office / Hub Heading ({editLang.toUpperCase()})</label>
            <input
              type="text"
              disabled={isSaving}
              value={getLoc(contactState.footerContactTitle, editLang)}
              onChange={(e) => {
                setContactState(prev => ({ ...prev, footerContactTitle: setLoc(prev.footerContactTitle, e.target.value, editLang) }));
                setContactChanged(true);
              }}
              placeholder={getLoc(defaults.footerContactTitle, editLang)}
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5 sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700">Physical Address</label>
            <input
              type="text"
              disabled={isSaving}
              value={contactState.contactAddress}
              onChange={(e) => {
                setContactState(prev => ({ ...prev, contactAddress: e.target.value }));
                setContactChanged(true);
              }}
              placeholder="Colombo, Sri Lanka"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Direct Desk Phone</label>
            <input
              type="text"
              disabled={isSaving}
              value={contactState.contactPhone}
              onChange={(e) => {
                setContactState(prev => ({ ...prev, contactPhone: e.target.value }));
                setContactChanged(true);
              }}
              placeholder="+94 11 234 5678"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Contact Email</label>
            <input
              type="email"
              disabled={isSaving}
              value={contactState.contactEmail}
              onChange={(e) => {
                setContactState(prev => ({ ...prev, contactEmail: e.target.value }));
                setContactChanged(true);
              }}
              placeholder="info@example.com"
              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          disabled={isSaving}
          onClick={handleSaveContact}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? 'Saving...' : 'Save Newsletter & Contact Info'}</span>
        </button>
      </div>
    </div>
  );
};
