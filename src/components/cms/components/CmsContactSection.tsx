import React, { useState, useEffect } from 'react';
import { Save, CheckCircle2, AlertCircle, Phone, Mail, MapPin, Clock, Navigation, Globe } from 'lucide-react';
import { StoreDatabase } from '../../../types';
import { ConfigService } from '../../../services/configService';

interface CmsContactSectionProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export function CmsContactSection({ db, onSaveDb }: CmsContactSectionProps) {
  const getInitialVal = (val: any) => {
    if (!val) return { en: '', si: '', ta: '' };
    if (typeof val === 'string') return { en: val, si: '', ta: '' };
    return { en: val.en || '', si: val.si || '', ta: val.ta || '' };
  };

  const [activeLang, setActiveLang] = useState<'en' | 'si' | 'ta'>('en');

  // Contact details
  const [draftEmail, setDraftEmail] = useState(db.config.contactEmail || '');
  const [draftPhone, setDraftPhone] = useState(db.config.contactPhone || '');
  const [draftAddress, setDraftAddress] = useState(db.config.contactAddress || '');

  // Localized headers and titles
  const [draftWelcomeTag, setDraftWelcomeTag] = useState(getInitialVal(db.config.contactWelcomeTag));
  const [draftGreetingTitle, setDraftGreetingTitle] = useState(getInitialVal(db.config.contactGreetingTitle));
  const [draftGreetingDesc, setDraftGreetingDesc] = useState(getInitialVal(db.config.contactGreetingDesc));
  const [draftOfficeTitle, setDraftOfficeTitle] = useState(getInitialVal(db.config.contactOfficeTitle));

  // Business hours and map
  const [draftHoursDesc, setDraftHoursDesc] = useState(getInitialVal(db.config.contactHoursDesc));
  const [draftHours, setDraftHours] = useState(db.config.contactHours || '');
  const [draftMapTitle, setDraftMapTitle] = useState(getInitialVal(db.config.contactMapTitle));
  const [draftMapCoords, setDraftMapCoords] = useState(getInitialVal(db.config.contactMapCoords));

  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    setDraftEmail(db.config.contactEmail || '');
    setDraftPhone(db.config.contactPhone || '');
    setDraftAddress(db.config.contactAddress || '');
    setDraftWelcomeTag(getInitialVal(db.config.contactWelcomeTag));
    setDraftGreetingTitle(getInitialVal(db.config.contactGreetingTitle));
    setDraftGreetingDesc(getInitialVal(db.config.contactGreetingDesc));
    setDraftOfficeTitle(getInitialVal(db.config.contactOfficeTitle));
    setDraftHoursDesc(getInitialVal(db.config.contactHoursDesc));
    setDraftHours(db.config.contactHours || '');
    setDraftMapTitle(getInitialVal(db.config.contactMapTitle));
    setDraftMapCoords(getInitialVal(db.config.contactMapCoords));
  }, [
    db.config.contactEmail,
    db.config.contactPhone,
    db.config.contactAddress,
    db.config.contactOfficeTitle,
    db.config.contactMapTitle,
    db.config.contactGreetingTitle,
    db.config.industry
  ]);

  const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

  const handleSaveChanges = async () => {
    setSaveStatus(null);
    if (!draftEmail.trim() || !EMAIL_REGEX.test(draftEmail.trim())) {
      setSaveStatus({ message: 'A valid Contact Email format (e.g. info@domain.com) is required.', type: 'error' });
      return;
    }

    setIsSaving(true);
    try {
      const updatedConfig = {
        contactEmail: draftEmail.trim(),
        contactPhone: draftPhone.trim(),
        contactAddress: draftAddress.trim(),
        contactWelcomeTag: draftWelcomeTag,
        contactGreetingTitle: draftGreetingTitle,
        contactGreetingDesc: draftGreetingDesc,
        contactOfficeTitle: draftOfficeTitle,
        contactHoursDesc: draftHoursDesc,
        contactHours: draftHours.trim(),
        contactMapTitle: draftMapTitle,
        contactMapCoords: draftMapCoords
      };

      await ConfigService.saveStoreConfig(updatedConfig);

      const updatedDb = {
        ...db,
        config: {
          ...db.config,
          ...updatedConfig
        }
      };
      onSaveDb(updatedDb);

      setSaveStatus({ message: 'Changes saved successfully!', type: 'success' });
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setSaveStatus({
        message: 'Error saving changes. Please retry.',
        type: 'error'
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 max-w-4xl text-left font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-800">Contact Details, Forms & Business Hours CMS</h3>
          <p className="text-xs text-slate-500 mt-0.5">Manage customer support hotlines, operating address, business hours, and map display.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
            {(['en', 'si', 'ta'] as const).map(l => (
              <button
                key={l}
                type="button"
                onClick={() => setActiveLang(l)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer border-0 ${
                  activeLang === l ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900 bg-transparent'
                }`}
              >
                {l === 'en' ? 'EN' : l === 'si' ? 'සිං' : 'த'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveChanges}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50 shadow-xs"
          >
            {isSaving ? (
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{isSaving ? 'Saving changes... Please wait.' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {saveStatus && (
        <div className={`p-3 rounded-xl flex items-center gap-2 text-xs font-medium ${
          saveStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {saveStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{saveStatus.message}</span>
        </div>
      )}

      {/* Core Communication Channels */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Direct Communication Channels</h4>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-emerald-600" />
              <span>Contact Support Email</span> <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              value={draftEmail}
              onChange={(e) => setDraftEmail(e.target.value)}
              placeholder="e.g. info@example.com"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>Hotline Phone / WhatsApp</span>
            </label>
            <input
              type="text"
              value={draftPhone}
              onChange={(e) => setDraftPhone(e.target.value)}
              placeholder="e.g. +94 11 234 5678"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>Physical Store / Dispatch Address</span>
          </label>
          <textarea
            rows={2}
            value={draftAddress}
            onChange={(e) => setDraftAddress(e.target.value)}
            placeholder="e.g. No. 45, Main Street, Colombo 03, Sri Lanka"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
        </div>
      </div>

      {/* Page Header Titles */}
      <div className="border-t border-slate-100 pt-4 space-y-4">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Page Header Copy ({activeLang.toUpperCase()})</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Eyebrow Tag</label>
            <input
              type="text"
              value={draftWelcomeTag[activeLang] || ''}
              onChange={(e) => setDraftWelcomeTag({ ...draftWelcomeTag, [activeLang]: e.target.value })}
              placeholder="e.g. COMMUNICATIONS DESK"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Office Title</label>
            <input
              type="text"
              value={draftOfficeTitle[activeLang] || ''}
              onChange={(e) => setDraftOfficeTitle({ ...draftOfficeTitle, [activeLang]: e.target.value })}
              placeholder="e.g. Central Operational Hub"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
            />
          </div>
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Greeting Headline</label>
          <input
            type="text"
            value={draftGreetingTitle[activeLang] || ''}
            onChange={(e) => setDraftGreetingTitle({ ...draftGreetingTitle, [activeLang]: e.target.value })}
            placeholder="e.g. Get in Touch with Our Team"
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
          />
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Subtext Description</label>
          <textarea
            rows={2}
            value={draftGreetingDesc[activeLang] || ''}
            onChange={(e) => setDraftGreetingDesc({ ...draftGreetingDesc, [activeLang]: e.target.value })}
            placeholder="e.g. Reach out for custom wholesale inquiries, order tracking, and partnership requests."
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
          />
        </div>
      </div>

      {/* Business Hours & Map Coordinates */}
      <div className="border-t border-slate-100 pt-4 space-y-4">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Business Operating Hours & Map Settings</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Standard Operating Hours (All Languages)</span>
            </label>
            <input
              type="text"
              value={draftHours}
              onChange={(e) => setDraftHours(e.target.value)}
              placeholder="e.g. Monday - Saturday: 8:30 AM - 6:00 PM"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Operating Hours Note ({activeLang.toUpperCase()})</span>
            </label>
            <input
              type="text"
              value={draftHoursDesc[activeLang] || ''}
              onChange={(e) => setDraftHoursDesc({ ...draftHoursDesc, [activeLang]: e.target.value })}
              placeholder="e.g. Closed on Public & Mercantile Holidays"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-emerald-600" />
              <span>Map Label Title ({activeLang.toUpperCase()})</span>
            </label>
            <input
              type="text"
              value={draftMapTitle[activeLang] || ''}
              onChange={(e) => setDraftMapTitle({ ...draftMapTitle, [activeLang]: e.target.value })}
              placeholder="e.g. Central Operational Hub & Client Desk"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-emerald-600" />
              <span>Map Coordinates / Region ({activeLang.toUpperCase()})</span>
            </label>
            <input
              type="text"
              value={draftMapCoords[activeLang] || ''}
              onChange={(e) => setDraftMapCoords({ ...draftMapCoords, [activeLang]: e.target.value })}
              placeholder="e.g. 6.9271° N, 79.8612° E · Registered Merchant Depot"
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
