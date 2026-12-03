import React from 'react';
import { Plus, Search, RefreshCw, FileText, ChevronUp, ChevronDown, Edit2, User, ExternalLink, Languages, Lock } from 'lucide-react';
import { StoreDatabase, Coupon } from '../../../../types';
import { CouponStatusFilter } from '../types';
import { PromotionService } from '../../../../services/promotionService';
import { generateCouponId, normalizeCustomId, isDuplicateCustomId } from '../../../../utils/idGenerator';

interface CouponsSubTabProps {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeCouponsCount: number;
  checkFreeTierLimit: (type: 'coupon' | 'promoter' | 'banner') => boolean;
  editingCoupon: any | null;
  setEditingCoupon: (c: any | null) => void;
  expandedCouponId: string | null;
  setExpandedCouponId: (id: string | null) => void;
  promoSearchQuery: string;
  setPromoSearchQuery: (sq: string) => void;
  couponStatusFilter: CouponStatusFilter;
  setCouponStatusFilter: (st: CouponStatusFilter) => void;
  setSelectedPromoterForDetails: (p: any) => void;
  getPromoVal: (val: any) => string;
  getEditingCouponDesc: (lang: 'en' | 'si' | 'ta') => string;
  setEditingCouponDesc: (lang: 'en' | 'si' | 'ta', val: string) => void;
  isTranslating: boolean;
  handleAutoTranslateCouponField: (text: string, field: 'name' | 'description') => void;
  t?: (key: string) => string;
  activeLanguage?: 'en' | 'si' | 'ta';
}

export function CouponsSubTab({
  db,
  onSaveDb,
  triggerStatus,
  activeCouponsCount,
  checkFreeTierLimit,
  editingCoupon,
  setEditingCoupon,
  expandedCouponId,
  setExpandedCouponId,
  promoSearchQuery,
  setPromoSearchQuery,
  couponStatusFilter,
  setCouponStatusFilter,
  setSelectedPromoterForDetails,
  getPromoVal,
  getEditingCouponDesc,
  setEditingCouponDesc,
  isTranslating,
  handleAutoTranslateCouponField,
  t = (k: string) => k,
  activeLanguage = 'en'
}: CouponsSubTabProps) {
  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon) return;

    const normalizedCustomId = normalizeCustomId(editingCoupon.customId);
    const tenantId = editingCoupon.tenantId || 'default-tenant';
    const currentId = editingCoupon.isNew ? undefined : editingCoupon.id;

    if (normalizedCustomId && isDuplicateCustomId(db.coupons || [], normalizedCustomId, currentId, tenantId)) {
      triggerStatus(`${t('promo_dup_custom_id_coupon')} (${normalizedCustomId})`, 'error');
      return;
    }

    const couponsList = [...(db.coupons || [])];
    const promoterObj = (db.referralPromoters || []).find(p => p.id === editingCoupon.promoterId);
    const promoterName = promoterObj ? promoterObj.name : editingCoupon.promoterName;
    const isEdit = !editingCoupon.isNew;
    const systemId = editingCoupon.isNew ? generateCouponId() : editingCoupon.id;

    const couponPayload: Coupon = {
      ...(isEdit ? (couponsList.find(c => c.id === systemId) || {}) : {}),
      id: systemId,
      customId: normalizedCustomId,
      code: editingCoupon.code.trim().toUpperCase(),
      name: editingCoupon.name,
      subjectLine: editingCoupon.subjectLine || editingCoupon.code,
      description: editingCoupon.description,
      discountType: editingCoupon.discountType || 'percentage',
      discountValue: Number(editingCoupon.discountValue),
      minimumOrderAmount: Number(editingCoupon.minimumOrderAmount || 0),
      usageLimit: editingCoupon.usageLimit ? Number(editingCoupon.usageLimit) : undefined,
      usageCount: isEdit ? Number(editingCoupon.usageCount || 0) : 0,
      startDate: editingCoupon.startDate || undefined,
      endDate: editingCoupon.endDate || undefined,
      promoterId: editingCoupon.promoterId || undefined,
      promoterName: promoterName || undefined,
      isActive: editingCoupon.isActive !== false,
      tenantId
    };

    let savedCoupon = couponPayload;
    try {
      const apiSaved = await PromotionService.saveCoupon(couponPayload, isEdit);
      if (apiSaved && apiSaved.id) {
        savedCoupon = { ...couponPayload, ...apiSaved };
      }
    } catch (apiErr: any) {
      const msg = String(apiErr?.message || '');
      if (
        msg.includes('DUPLICATE_CUSTOM_ID') ||
        msg.includes('DUPLICATE_COUPON_CODE') ||
        msg.includes('409') ||
        msg.includes('already assigned') ||
        msg.includes('already exists')
      ) {
        triggerStatus(msg, 'error');
        return;
      }
      console.warn('[PromotionService] Fallback to local coupon save:', msg);
    }

    if (isEdit) {
      const idx = couponsList.findIndex(c => c.id === savedCoupon.id);
      if (idx !== -1) couponsList[idx] = savedCoupon;
      else couponsList.unshift(savedCoupon);
      triggerStatus(`${savedCoupon.code} — ${t('promo_coupon_updated')}`, 'success');
    } else {
      couponsList.push(savedCoupon);
      triggerStatus(`${savedCoupon.code} — ${t('promo_coupon_created')}`, 'success');
    }
    onSaveDb({ ...db, coupons: couponsList });
    setEditingCoupon(null);
  };

  const filteredCoupons = (db.coupons || []).filter(c => {
    const query = promoSearchQuery.toLowerCase();
    const cName = getPromoVal(c.name).toLowerCase();
    const cDesc = getPromoVal(c.description).toLowerCase();
    const cSubj = getPromoVal(c.subjectLine).toLowerCase();
    const promoterName = (c.promoterName || '').toLowerCase();
    const matchesQuery = (c.code || '').toLowerCase().includes(query) ||
      (c.customId || '').toLowerCase().includes(query) ||
      cSubj.includes(query) || cName.includes(query) || cDesc.includes(query) || promoterName.includes(query);

    if (!matchesQuery) return false;
    if (couponStatusFilter === 'ACTIVE') return c.isActive !== false;
    if (couponStatusFilter === 'INACTIVE') return c.isActive === false;
    if (couponStatusFilter === 'INACTIVE_CREATED') return c.isActive === false && (c.usageCount || 0) === 0;
    if (couponStatusFilter === 'PENDING') return Boolean(c.startDate && new Date(c.startDate) > new Date());
    if (couponStatusFilter === 'DRAFT') return Boolean((c as any).isDraft) || (!c.startDate && c.isActive === false);
    return true;
  });

  return (
    <div className="space-y-6 text-left">
      {editingCoupon ? (
        <form onSubmit={handleSaveCoupon} className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 text-left">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            🎟️ {editingCoupon.isNew ? t('promo_create_coupon_title') : t('promo_modify_coupon_title')}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
                <Lock className="w-3 h-3 text-slate-400" /> {t('promo_system_id_immutable')}
              </label>
              <input
                type="text"
                readOnly
                disabled
                value={editingCoupon.isNew ? 'Auto-assigned CPN-<uuid>' : (editingCoupon.id || '')}
                className="w-full bg-slate-100/80 text-slate-600 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono cursor-not-allowed select-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">
                {t('promo_custom_id_editable')}
              </label>
              <input
                type="text"
                value={editingCoupon.customId || ''}
                onChange={(e) => setEditingCoupon({ ...editingCoupon, customId: e.target.value })}
                placeholder="CMP-SEASON-15"
                className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_coupon_code_label')}</label>
              <input
                type="text"
                required
                value={editingCoupon.code || ''}
                onChange={(e) => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                placeholder="SEASON15"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 text-left"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_subject_line_label')}</label>
              <input
                type="text"
                value={editingCoupon.subjectLine || ''}
                onChange={(e) => setEditingCoupon({ ...editingCoupon, subjectLine: e.target.value })}
                placeholder="15% Off Seasonal Collection"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-left font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_linked_promoter_label')}</label>
              <select
                value={editingCoupon.promoterId || ''}
                onChange={(e) => {
                  const promoter = (db.referralPromoters || []).find(p => p.id === e.target.value);
                  setEditingCoupon({
                    ...editingCoupon,
                    promoterId: e.target.value,
                    promoterName: promoter ? promoter.name : ''
                  });
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-left text-slate-700 font-medium"
              >
                <option value="">{t('promo_no_linked_promoter')}</option>
                {(db.referralPromoters || []).map(p => (
                  <option key={p.id} value={p.id}>
                    🤝 {p.name} ({p.referralCode}{p.affiliatedInstitute ? ` - ${p.affiliatedInstitute}` : ''})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_discount_type_label')}</label>
              <select
                value={editingCoupon.discountType || 'percentage'}
                onChange={(e) => setEditingCoupon({ ...editingCoupon, discountType: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-left font-medium"
              >
                <option value="percentage">{t('promo_discount_pct')}</option>
                <option value="fixed">{t('promo_discount_fixed')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_discount_amount_label')}</label>
              <input
                type="number"
                required
                min="1"
                value={editingCoupon.discountValue || ''}
                onChange={(e) => setEditingCoupon({ ...editingCoupon, discountValue: e.target.value })}
                placeholder="15 / 500"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-left font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_min_order_label')}</label>
              <input
                type="number"
                value={editingCoupon.minimumOrderAmount || ''}
                onChange={(e) => setEditingCoupon({ ...editingCoupon, minimumOrderAmount: e.target.value })}
                placeholder="2500"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-left font-medium"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200/60 justify-end">
            <button
              type="button"
              onClick={() => setEditingCoupon(null)}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              {t('cancel') || 'Cancel'}
            </button>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2 text-xs font-bold rounded-xl transition cursor-pointer border-0 shadow-xs"
            >
              {t('promo_save_coupon_btn')}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div>
            <p className="text-xs font-bold text-slate-800">{t('promo_engine_title')}</p>
            <p className="text-[11px] text-slate-500">
              {t('promo_active_coupons_label')} <strong className="text-emerald-700 font-mono">{activeCouponsCount} / 2</strong> ({t('free_tier_limit') || 'Free Tier Limit'})
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (checkFreeTierLimit('coupon')) {
                setEditingCoupon({ isNew: true, customId: '', isActive: true, discountType: 'percentage', minimumOrderAmount: 0 });
              }
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-3xs border-0"
          >
            <Plus className="w-4 h-4" /> {t('create_new_coupon') || 'Add New Coupon'}
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-[#FAF7F2] p-3.5 rounded-2xl border border-amber-200/90 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['ALL', 'ACTIVE', 'INACTIVE', 'INACTIVE_CREATED', 'PENDING', 'DRAFT'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setCouponStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer border ${
                  couponStatusFilter === st
                    ? 'bg-[#8B3E12] text-white border-[#60290A]'
                    : 'bg-[#FFFDF9] text-amber-950 hover:bg-amber-100/70 border-amber-300/80'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-amber-200/90 overflow-hidden shadow-xs">
        {filteredCoupons.length === 0 ? (
          <div className="p-12 text-center text-amber-800/60 space-y-2">
            <FileText className="w-8 h-8 mx-auto text-amber-400" />
            <p className="text-xs font-semibold">{t('no_coupons_match') || 'No promotional coupons match your current status or search filter.'}</p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Coupon Cards */}
            <div className="md:hidden divide-y divide-amber-100">
              {filteredCoupons.map((c) => (
                <div key={c.id} className="p-4 space-y-2.5 hover:bg-amber-100/40 transition">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="font-mono font-bold text-sm text-amber-900">{c.code}</div>
                      <div className="flex flex-wrap gap-1">
                        {c.customId && (
                          <span className="bg-emerald-700 text-white text-[9px] px-1.5 py-0.5 rounded font-bold">{c.customId}</span>
                        )}
                        <span className="bg-slate-100 text-slate-400 text-[9px] px-1.5 py-0.5 rounded" title={`System ID: ${c.id}`}>
                          {c.id.length > 14 ? `${c.id.slice(0, 10)}…` : c.id}
                        </span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${c.isActive !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {c.isActive !== false ? (t('active') || 'Active') : (t('inactive') || 'Inactive')}
                    </span>
                  </div>

                  <div className="bg-[#FAF7F2] rounded-xl p-3 border border-amber-200/70 space-y-1 text-xs">
                    <p className="font-semibold text-slate-800">{getPromoVal(c.description) || c.code}</p>
                    <p className="text-slate-600 font-mono text-[11px] font-bold">
                      {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `${c.discountValue} LKR OFF`}
                    </p>
                    <p className="text-[11px] text-slate-600 pt-1 border-t border-amber-200/50">
                      <span className="font-bold text-slate-400 uppercase text-[10px] mr-1">{t('promoter') || 'Promoter'}:</span>
                      {c.promoterName || t('promo_direct_label')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 text-xs pt-1">
                    <button onClick={() => setEditingCoupon(c)} className="text-amber-800 font-bold border-0 bg-transparent cursor-pointer px-2 py-1">{t('edit') || 'Edit'}</button>
                    <button
                      onClick={async () => {
                        try {
                          await PromotionService.deleteCoupon(c.id);
                        } catch {}
                        const updated = (db.coupons || []).filter(item => item.id !== c.id);
                        onSaveDb({ ...db, coupons: updated });
                        triggerStatus(`${c.code} — ${t('promo_coupon_deleted')}`, 'success');
                      }}
                      className="text-rose-600 font-bold border-0 bg-transparent cursor-pointer px-2 py-1"
                    >
                      {t('delete') || 'Delete'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-amber-200/90 bg-[#FAF7F2] font-black uppercase text-[10px] text-amber-950">
                    <th className="py-3 px-4">{t('coupon_code') || 'CODE'}</th>
                    <th className="py-3 px-4">{t('discount_details') || 'DISCOUNT DETAILS'}</th>
                    <th className="py-3 px-4">{t('promoter') || 'PROMOTER'}</th>
                    <th className="py-3 px-4">{t('status') || 'STATUS'}</th>
                    <th className="py-3 px-4 text-right">{t('actions') || 'ACTIONS'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100">
                  {filteredCoupons.map((c) => (
                    <tr key={c.id} className="hover:bg-amber-100/50">
                      <td className="py-3 px-4 font-mono font-bold text-amber-900">
                        <div>{c.code}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {c.customId && (
                            <span className="bg-emerald-700 text-white text-[9px] px-1.5 py-0.5 rounded font-bold">{c.customId}</span>
                          )}
                          <span className="bg-slate-100 text-slate-400 text-[9px] px-1.5 py-0.5 rounded" title={`System ID: ${c.id}`}>
                            {c.id.length > 14 ? `${c.id.slice(0, 10)}…` : c.id}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">{getPromoVal(c.description) || c.code}</p>
                        <p className="text-slate-500 font-mono text-[11px]">{c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `${c.discountValue} LKR OFF`}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">{c.promoterName || t('promo_direct_label')}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${c.isActive !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                          {c.isActive !== false ? (t('active') || 'Active') : (t('inactive') || 'Inactive')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button onClick={() => setEditingCoupon(c)} className="text-amber-800 font-bold border-0 bg-transparent cursor-pointer">{t('edit') || 'Edit'}</button>
                        <button 
                          onClick={async () => {
                            try {
                              await PromotionService.deleteCoupon(c.id);
                            } catch {}
                            const updated = (db.coupons || []).filter(item => item.id !== c.id);
                            onSaveDb({ ...db, coupons: updated });
                            triggerStatus(`${c.code} — ${t('promo_coupon_deleted')}`, 'success');
                          }}
                          className="text-rose-600 font-bold border-0 bg-transparent cursor-pointer"
                        >
                          {t('delete') || 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
