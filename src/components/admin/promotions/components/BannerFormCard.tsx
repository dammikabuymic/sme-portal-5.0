import React from 'react';
import { Lock, Trash2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';

const GRADIENT_PRESETS = [
  { id: 'from-emerald-950 via-teal-950 to-slate-900', label: 'Emerald Forest', bg: 'bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-900' },
  { id: 'from-amber-950 via-stone-900 to-amber-900', label: 'Amber Harvest', bg: 'bg-gradient-to-r from-amber-950 via-stone-900 to-amber-900' },
  { id: 'from-purple-950 via-indigo-950 to-slate-950', label: 'Royal Purple', bg: 'bg-gradient-to-r from-purple-950 via-indigo-950 to-slate-950' },
  { id: 'from-cyan-950 via-blue-950 to-slate-950', label: 'Ocean Deep', bg: 'bg-gradient-to-r from-cyan-950 via-blue-950 to-slate-950' },
  { id: 'from-slate-950 via-slate-900 to-neutral-900', label: 'Sleek Slate', bg: 'bg-gradient-to-r from-slate-950 via-slate-900 to-neutral-900' },
  { id: 'from-rose-950 via-pink-950 to-slate-950', label: 'Ruby Romance', bg: 'bg-gradient-to-r from-rose-950 via-pink-950 to-slate-950' }
];

interface BannerFormCardProps {
  db: StoreDatabase;
  editingBanner: any;
  setEditingBanner: (b: any | null) => void;
  showOtherLangs: boolean;
  setShowOtherLangs: (val: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  onDelete: (bannerId: string) => void;
  t: (key: string) => string;
}

export const BannerFormCard: React.FC<BannerFormCardProps> = ({
  db,
  editingBanner,
  setEditingBanner,
  showOtherLangs,
  setShowOtherLangs,
  onSubmit,
  onDelete,
  t
}) => {
  const getEditingBannerTitle = (lang: 'en' | 'si' | 'ta') => {
    if (!editingBanner?.title) return '';
    if (typeof editingBanner.title === 'string') return lang === 'en' ? editingBanner.title : '';
    return editingBanner.title[lang] || '';
  };

  const setEditingBannerTitle = (lang: 'en' | 'si' | 'ta', val: string) => {
    if (!editingBanner) return;
    const current = typeof editingBanner.title === 'string'
      ? { en: editingBanner.title, si: '', ta: '' }
      : { en: '', si: '', ta: '', ...editingBanner.title };
    current[lang] = val;
    setEditingBanner({ ...editingBanner, title: current });
  };

  const getEditingBannerSubtitle = (lang: 'en' | 'si' | 'ta') => {
    if (!editingBanner?.subtitle) return '';
    if (typeof editingBanner.subtitle === 'string') return lang === 'en' ? editingBanner.subtitle : '';
    return editingBanner.subtitle[lang] || '';
  };

  const setEditingBannerSubtitle = (lang: 'en' | 'si' | 'ta', val: string) => {
    if (!editingBanner) return;
    const current = typeof editingBanner.subtitle === 'string'
      ? { en: editingBanner.subtitle, si: '', ta: '' }
      : { en: '', si: '', ta: '', ...editingBanner.subtitle };
    current[lang] = val;
    setEditingBanner({ ...editingBanner, subtitle: current });
  };

  return (
    <form onSubmit={onSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 text-left animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <span>📢</span>
          <span>{editingBanner.isNew ? 'Create New Promotional Banner' : 'Modify Promotional Banner'}</span>
        </h4>
        <button
          type="button"
          onClick={() => setShowOtherLangs(!showOtherLangs)}
          className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
        >
          {showOtherLangs ? 'Hide Sinhala/Tamil Fields' : '+ Multilingual (Sinhala / Tamil)'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-400" /> {t('promo_system_id_immutable')}
          </label>
          <input
            type="text"
            readOnly
            disabled
            value={editingBanner.isNew ? 'Auto-assigned PEV-<uuid>' : (editingBanner.id || '')}
            className="w-full bg-slate-100/80 text-slate-600 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono cursor-not-allowed select-all"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">
            {t('promo_custom_id_editable')}
          </label>
          <input
            type="text"
            value={editingBanner.customId || ''}
            onChange={(e) => setEditingBanner({ ...editingBanner, customId: e.target.value })}
            placeholder="EVT-SEASON-2026"
            className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Eyebrow Tag / Pill Badge
          </label>
          <input
            type="text"
            value={typeof editingBanner.badge === 'string' ? editingBanner.badge : (editingBanner.badge?.en || '')}
            onChange={(e) => {
              const enVal = e.target.value;
              const current = typeof editingBanner.badge === 'object' ? editingBanner.badge : { en: enVal };
              setEditingBanner({ ...editingBanner, badge: { ...current, en: enVal } });
            }}
            placeholder="e.g. SEASONAL SALE, SPECIAL OFFER"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Target Destination Page
          </label>
          <select
            value={editingBanner.targetPage || 'home'}
            onChange={(e) => setEditingBanner({ ...editingBanner, targetPage: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
          >
            <option value="home">Home Page Promotional Banner</option>
            <option value="all">Storewide (All Pages)</option>
            <option value="catalog">Catalog / Shop View</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Main Headline (English) *
          </label>
          <input
            type="text"
            required
            value={getEditingBannerTitle('en')}
            onChange={(e) => setEditingBannerTitle('en', e.target.value)}
            placeholder="SEASONAL HARVEST: UP TO 20% OFF STOREWIDE"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none font-black text-slate-900"
          />
        </div>

        {showOtherLangs && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Headline (සිංහල)</label>
              <input
                type="text"
                value={getEditingBannerTitle('si')}
                onChange={(e) => setEditingBannerTitle('si', e.target.value)}
                placeholder="සෘතුමය අස්වැන්න: 20% දක්වා වට්ටම්"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Headline (தமிழ்)</label>
              <input
                type="text"
                value={getEditingBannerTitle('ta')}
                onChange={(e) => setEditingBannerTitle('ta', e.target.value)}
                placeholder="பருவகால அறுவடை: 20% வரை தள்ளுபடி"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </>
        )}

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Offer Subtitle &amp; Description (English)
          </label>
          <textarea
            rows={2}
            value={getEditingBannerSubtitle('en')}
            onChange={(e) => setEditingBannerSubtitle('en', e.target.value)}
            placeholder="Free island-wide courier delivery on eligible orders over Rs. 3,500."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
        </div>

        {showOtherLangs && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subtitle (සිංහල)</label>
              <input
                type="text"
                value={getEditingBannerSubtitle('si')}
                onChange={(e) => setEditingBannerSubtitle('si', e.target.value)}
                placeholder="රු. 3,500 ට වැඩි ඇණවුම් සඳහා නොමිලේ කුරියර් බෙදාහැරීම"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subtitle (தமிழ்)</label>
              <input
                type="text"
                value={getEditingBannerSubtitle('ta')}
                onChange={(e) => setEditingBannerSubtitle('ta', e.target.value)}
                placeholder="ரூ. 3,500க்கு மேற்பட்ட ஆர்டர்களுக்கு இலவச கூரியர் விநியோகம்"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">CTA Button Text</label>
          <input
            type="text"
            value={typeof editingBanner.ctaText === 'string' ? editingBanner.ctaText : (editingBanner.ctaText?.en || editingBanner.message?.en || editingBanner.message || 'Shop Now')}
            onChange={(e) => {
              const val = e.target.value;
              setEditingBanner({
                ...editingBanner,
                ctaText: typeof editingBanner.ctaText === 'object' ? { ...editingBanner.ctaText, en: val } : val,
                message: typeof editingBanner.message === 'object' ? { ...editingBanner.message, en: val } : val
              });
            }}
            placeholder="e.g. Shop Now, Claim Offer, Browse Deals"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Link URL</label>
          <input
            type="text"
            value={editingBanner.linkUrl || ''}
            onChange={(e) => setEditingBanner({ ...editingBanner, linkUrl: e.target.value })}
            placeholder="e.g. /shop, /contact, or category ID"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Background Image URL (Optional)</label>
          <input
            type="url"
            value={editingBanner.bannerImage || ''}
            onChange={(e) => setEditingBanner({ ...editingBanner, bannerImage: e.target.value })}
            placeholder="https://images.unsplash.com/photo-..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
          />
          {editingBanner.bannerImage && (
            <div className="mt-2 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <img src={editingBanner.bannerImage} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Background Gradient Theme</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {GRADIENT_PRESETS.map((preset) => {
              const isSelected = (editingBanner.bgGradient || GRADIENT_PRESETS[0].id) === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setEditingBanner({ ...editingBanner, bgGradient: preset.id })}
                  className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2 cursor-pointer ${
                    isSelected ? 'border-emerald-600 ring-2 ring-emerald-600/30 font-bold bg-slate-50' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full ${preset.bg} shrink-0 border border-white/40 shadow-xs`} />
                  <span className="text-[11px] break-words text-slate-800 min-w-0">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">{t('promo_linked_coupon_label')}</label>
          <select
            value={editingBanner.couponCode || ''}
            onChange={(e) => setEditingBanner({ ...editingBanner, couponCode: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none font-medium"
          >
            <option value="">{t('promo_no_auto_coupon')}</option>
            {(db.coupons || []).map(c => (
              <option key={c.id} value={c.code}>
                🎟️ {c.code} ({c.discountType === 'percentage' ? `${c.discountValue}%` : `LKR ${c.discountValue}`})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">{t('promo_linked_promoter_label')}</label>
          <select
            value={editingBanner.promoterId || ''}
            onChange={(e) => setEditingBanner({ ...editingBanner, promoterId: e.target.value })}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none font-medium"
          >
            <option value="">{t('promo_no_linked_partner_opt')}</option>
            {(db.referralPromoters || []).map(p => (
              <option key={p.id} value={p.id}>
                🤝 {p.name} ({p.referralCode})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">{t('promo_timeframe_label')}</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="date"
              value={editingBanner.startDate || ''}
              onChange={(e) => setEditingBanner({ ...editingBanner, startDate: e.target.value })}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs text-slate-700"
            />
            <input
              type="date"
              value={editingBanner.endDate || ''}
              onChange={(e) => setEditingBanner({ ...editingBanner, endDate: e.target.value })}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs text-slate-700"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-4">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={editingBanner.isActive !== false}
              onChange={(e) => setEditingBanner({ ...editingBanner, isActive: e.target.checked })}
              className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
            />
            <span className="text-xs font-bold text-slate-800">Publish as Active Live Banner</span>
          </label>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-3 border-t border-slate-200/60">
        {!editingBanner.isNew ? (
          <button
            type="button"
            onClick={() => onDelete(editingBanner.id)}
            className="text-rose-600 hover:text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer py-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Banner</span>
          </button>
        ) : <span />}

        <div className="flex flex-wrap gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => setEditingBanner(null)}
            className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            {t('cancel') || 'Cancel'}
          </button>
          <button
            type="submit"
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2 text-xs font-bold rounded-xl transition cursor-pointer border-0 shadow-xs"
          >
            {editingBanner.isNew ? 'Publish Promotional Banner' : 'Save Changes'}
          </button>
        </div>
      </div>
    </form>
  );
};
