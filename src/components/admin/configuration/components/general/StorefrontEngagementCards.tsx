import React from 'react';
import { MessageSquare, ShoppingBag, Shuffle, CheckCircle2 } from 'lucide-react';
import { StoreDatabase } from '../../../../../types';
import { ConfigService } from '../../../../../services/configService';
import {
  buildSanitizedRecentOrderHighlights,
  getRecentOrdersPopupSource,
  isRecentOrdersPopupEnabled
} from '../../../../../utils/recentOrdersPopupHelper';

interface StorefrontEngagementCardsProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage: 'en' | 'si' | 'ta';
}

export const StorefrontEngagementCards: React.FC<StorefrontEngagementCardsProps> = ({
  db,
  onSaveDb,
  triggerStatus,
  activeLanguage
}) => {
  const popupEnabled = isRecentOrdersPopupEnabled(db.config);
  const popupSource = getRecentOrdersPopupSource(db.config);
  const realOrdersCount = buildSanitizedRecentOrderHighlights(db.orders, 50).length;

  const updatePopupSettings = (nextEnabled: boolean, nextSource: 'random' | 'actual', statusMsg: string) => {
    const updatedPageSections = {
      ...(db.config.pageSections || {}),
      home: {
        ...(db.config.pageSections?.home || {}),
        recentOrdersPopup: nextEnabled
      }
    };
    const updatedConfig = {
      ...db.config,
      enableRecentOrdersPopup: nextEnabled,
      recentOrdersPopupSource: nextSource,
      pageSections: updatedPageSections
    };
    ConfigService.saveStoreConfig({
      enableRecentOrdersPopup: nextEnabled,
      recentOrdersPopupSource: nextSource,
      pageSections: updatedPageSections
    }).catch((e) => {
      console.warn('[ConfigService] Recent orders popup setting fallback:', e.message);
    });
    onSaveDb({ ...db, config: updatedConfig });
    triggerStatus(statusMsg, 'success');
  };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4 text-left font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4.5 h-4.5 text-emerald-600" />
                {activeLanguage === 'si'
                  ? 'WhatsApp සෘජු විමසීම් සහ ඇණවුම් බොත්තම්'
                  : activeLanguage === 'ta'
                  ? 'WhatsApp நேரடி விசாரணைகள் & ஆர்டர் பொத்தான்கள்'
                  : 'WhatsApp Deep-Link Inquiries & Instant Orders'}
              </h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wide">
                Default: On
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              {activeLanguage === 'si'
                ? 'නිෂ්පාදන කාඩ්පත්, මුල් පිටුවේ කොටස් සහ නිෂ්පාදන විස්තර මොඩල හරහා WhatsApp විමසීම් බොත්තම් සක්‍රීය හෝ අක්‍රීය කරන්න. අක්‍රිය කළ විට, සාප්පු සවාරි බොත්තම සම්පූර්ණ පළලක් ගනී.'
                : activeLanguage === 'ta'
                ? 'அனைத்து தயாரிப்பு அட்டைகள், முகப்பு பக்க பகுதிகள் மற்றும் தயாரிப்பு விவர சாளரங்களில் WhatsApp விசாரணை பொத்தான்களை இயக்கவும் அல்லது மறைக்கவும். முடக்கப்பட்டால் முதன்மை பொத்தான் முழு அகலத்தைப் பெறும்.'
                : 'Control whether deep-link WhatsApp inquiry and quick order buttons appear on product cards, catalog layouts, and product detail modals. When disabled, the primary action button gracefully expands to full width.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className={`text-xs font-bold ${db.config.enableWhatsAppInquiries !== false ? 'text-emerald-700' : 'text-slate-500'}`}>
              {db.config.enableWhatsAppInquiries !== false ? 'Shown (Enabled)' : 'Hidden (Disabled)'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={db.config.enableWhatsAppInquiries !== false}
              aria-label="Toggle WhatsApp Inquiries Buttons"
              onClick={() => {
                const nextEnabled = db.config.enableWhatsAppInquiries === false;
                const updatedConfig = { ...db.config, enableWhatsAppInquiries: nextEnabled };
                ConfigService.saveStoreConfig({ enableWhatsAppInquiries: nextEnabled }).catch(e => {
                  console.warn('[ConfigService] WhatsApp inquiries setting fallback:', e.message);
                });
                onSaveDb({ ...db, config: updatedConfig });
                triggerStatus(
                  nextEnabled ? 'WhatsApp inquiry buttons enabled across storefront.' : 'WhatsApp inquiry buttons hidden from storefront.',
                  'success'
                );
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 ${
                db.config.enableWhatsAppInquiries !== false ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  db.config.enableWhatsAppInquiries !== false ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/85 p-6 space-y-4 text-left font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-4.5 h-4.5 text-emerald-600" />
                {activeLanguage === 'si'
                  ? 'මෑතකදී ඇණවුම් කළ අයිතම (ඩෙස්ක්ටොප් වම් කෙළවරේ කවුළුව)'
                  : activeLanguage === 'ta'
                  ? 'சமீபத்தில் ஆர்டர் செய்த பொருட்கள் (டெஸ்க்டாப் கீழ்-இடது சாளரம்)'
                  : 'Desktop "Recently Ordered" Popup Window'}
              </h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 uppercase tracking-wide">
                Desktop Bottom-Left
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              {activeLanguage === 'si'
                ? 'ඩෙස්ක්ටොප් දසුනේ පහළ වම් කෙළවරේ පෙන්වන "මෑතකදී ඇණවුම් කළ අයිතම" කවුළුව සක්‍රීය හෝ අක්‍රීය කරන්න. සසම්භාවී නිෂ්පාදන හෝ සැබෑ ඇණවුම් වලින් තෝරාගත හැක.'
                : activeLanguage === 'ta'
                ? 'டெஸ்க்டாப் காட்சியின் கீழ்-இடது மூலையில் தோன்றும் சமீபத்தில் ஆர்டர் செய்யப்பட்ட பொருட்கள் சாளரத்தை இயக்கவும் அல்லது முடக்கவும்.'
                : 'Enable or disable the bottom-left desktop popup showcasing recently ordered items. Start with random catalog items and switch to actual customer orders anytime.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className={`text-xs font-bold ${popupEnabled ? 'text-emerald-700' : 'text-slate-500'}`}>
              {popupEnabled ? 'Shown (Enabled)' : 'Hidden (Disabled)'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={popupEnabled}
              aria-label="Toggle Desktop Recently Ordered Popup Window"
              onClick={() =>
                updatePopupSettings(
                  !popupEnabled,
                  popupSource,
                  !popupEnabled ? 'Desktop recently ordered popup window enabled.' : 'Desktop recently ordered popup window disabled.'
                )
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 ${
                popupEnabled ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  popupEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 ${!popupEnabled ? 'opacity-60' : ''}`}>
          <button
            type="button"
            onClick={() => updatePopupSettings(popupEnabled, 'random', 'Recently ordered popup set to rotate random catalog items.')}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
              popupSource === 'random' ? 'bg-emerald-50 border-emerald-600 text-emerald-950 ring-1 ring-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Shuffle className={`w-4 h-4 mt-0.5 shrink-0 ${popupSource === 'random' ? 'text-emerald-700' : 'text-slate-400'}`} />
            <div className="min-w-0">
              <div className="text-xs font-bold flex items-center gap-2">
                <span>Random Catalog Items</span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/80 border border-slate-200 text-slate-600">Default</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Cycles random active products from your store catalog ({(db.products || []).length} items available).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => updatePopupSettings(popupEnabled, 'actual', 'Recently ordered popup assigned to actual placed customer orders.')}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
              popupSource === 'actual' ? 'bg-emerald-50 border-emerald-600 text-emerald-950 ring-1 ring-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${popupSource === 'actual' ? 'text-emerald-700' : 'text-slate-400'}`} />
            <div className="min-w-0">
              <div className="text-xs font-bold flex items-center gap-2">
                <span>Actual Ordered Items</span>
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white/80 border border-slate-200 text-slate-600 tabular-nums">
                  {realOrdersCount} orders
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                {realOrdersCount > 0
                  ? 'Displays real non-cancelled customer orders placed in your store.'
                  : 'Assigns popup strictly to real orders once placed (hides cleanly when 0 orders exist).'}
              </p>
            </div>
          </button>
        </div>
      </div>
    </>
  );
};
