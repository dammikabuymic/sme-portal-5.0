import React from 'react';
import { Plus, Award, MessageSquare, History, Edit2, Trash2, Lock } from 'lucide-react';
import { StoreDatabase, ReferralPromoter } from '../../../../types';
import { PromotionService } from '../../../../services/promotionService';
import { generatePromoterId, normalizeCustomId, isDuplicateCustomId } from '../../../../utils/idGenerator';

interface PromotersSubTabProps {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activePromotersCount: number;
  checkFreeTierLimit: (type: 'coupon' | 'promoter' | 'banner') => boolean;
  editingPromoter: any | null;
  setEditingPromoter: (p: any | null) => void;
  setSelectedPromoterForDetails: (p: ReferralPromoter | null) => void;
  promoSearchQuery: string;
  t?: (key: string) => string;
}

export function PromotersSubTab({
  db,
  onSaveDb,
  triggerStatus,
  activePromotersCount,
  checkFreeTierLimit,
  editingPromoter,
  setEditingPromoter,
  setSelectedPromoterForDetails,
  promoSearchQuery,
  t = (k: string) => k
}: PromotersSubTabProps) {
  const handleSavePromoter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromoter) return;

    const normalizedCustomId = normalizeCustomId(editingPromoter.customId);
    const tenantId = editingPromoter.tenantId || 'default-tenant';
    const currentId = editingPromoter.isNew ? undefined : editingPromoter.id;

    if (normalizedCustomId && isDuplicateCustomId(db.referralPromoters || [], normalizedCustomId, currentId, tenantId)) {
      triggerStatus(`${t('promo_dup_custom_id_promoter')} (${normalizedCustomId})`, 'error');
      return;
    }

    const promotersList = [...(db.referralPromoters || [])];
    const fullName = `${editingPromoter.firstName || ''} ${editingPromoter.lastName || ''}`.trim() || editingPromoter.name;
    const refCode = editingPromoter.referralCode.trim().toUpperCase();
    const isEdit = !editingPromoter.isNew;
    const systemId = editingPromoter.isNew ? generatePromoterId() : editingPromoter.id;

    if (promotersList.some(p => p.id !== systemId && p.referralCode.trim().toUpperCase() === refCode)) {
      triggerStatus(t('promo_dup_ref_code'), 'error');
      return;
    }

    const promoterPayload: ReferralPromoter = {
      ...(isEdit ? (promotersList.find(p => p.id === systemId) || {}) : {}),
      id: systemId,
      customId: normalizedCustomId,
      name: fullName,
      firstName: editingPromoter.firstName,
      lastName: editingPromoter.lastName,
      affiliatedInstitute: editingPromoter.affiliatedInstitute,
      email: editingPromoter.email?.trim(),
      mobileNo: editingPromoter.mobileNo?.trim(),
      whatsappNo: editingPromoter.whatsappNo?.trim() || editingPromoter.mobileNo?.trim(),
      referralCode: refCode,
      commissionRate: Number(editingPromoter.commissionRate),
      totalEarnings: isEdit ? Number(editingPromoter.totalEarnings || 0) : 0,
      isActive: editingPromoter.isActive !== false,
      createdAt: editingPromoter.createdAt || new Date().toISOString(),
      campaignsHistory: editingPromoter.campaignsHistory || [],
      tenantId
    };

    let savedPromoter = promoterPayload;
    try {
      const apiSaved = await PromotionService.savePromoter(promoterPayload, isEdit);
      if (apiSaved && apiSaved.id) {
        savedPromoter = { ...promoterPayload, ...apiSaved };
      }
    } catch (apiErr: any) {
      const msg = String(apiErr?.message || '');
      if (
        msg.includes('DUPLICATE_CUSTOM_ID') ||
        msg.includes('DUPLICATE_REFERRAL_CODE') ||
        msg.includes('409') ||
        msg.includes('already assigned') ||
        msg.includes('already exists')
      ) {
        triggerStatus(msg, 'error');
        return;
      }
      console.warn('[PromotionService] Fallback to local promoter save:', msg);
    }

    if (isEdit) {
      const idx = promotersList.findIndex(p => p.id === savedPromoter.id);
      if (idx !== -1) promotersList[idx] = savedPromoter;
      else promotersList.unshift(savedPromoter);
      triggerStatus(`${savedPromoter.name} — ${t('promo_promoter_updated')}`, 'success');
    } else {
      promotersList.push(savedPromoter);
      triggerStatus(`${savedPromoter.name} — ${t('promo_promoter_registered')}`, 'success');
    }
    onSaveDb({ ...db, referralPromoters: promotersList });
    setEditingPromoter(null);
  };

  const filteredPromoters = (db.referralPromoters || []).filter(p =>
    p.name.toLowerCase().includes(promoSearchQuery.toLowerCase()) ||
    (p.customId || '').toLowerCase().includes(promoSearchQuery.toLowerCase()) ||
    (p.affiliatedInstitute || '').toLowerCase().includes(promoSearchQuery.toLowerCase()) ||
    p.referralCode.toLowerCase().includes(promoSearchQuery.toLowerCase()) ||
    (p.email || '').toLowerCase().includes(promoSearchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left">
      {editingPromoter ? (
        <form onSubmit={handleSavePromoter} className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 text-left">
          <h4 className="text-sm font-bold text-slate-800">
            🤝 {editingPromoter.isNew ? t('promo_register_promoter_title') : t('promo_modify_promoter_title')}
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
                value={editingPromoter.isNew ? 'Auto-assigned PRM-<uuid>' : (editingPromoter.id || '')}
                className="w-full bg-slate-100/80 text-slate-600 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono cursor-not-allowed select-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">
                {t('promo_custom_id_editable')}
              </label>
              <input
                type="text"
                value={editingPromoter.customId || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, customId: e.target.value })}
                placeholder="PARTNER-01"
                className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-600/30 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_first_name')}</label>
              <input
                type="text"
                required
                value={editingPromoter.firstName || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, firstName: e.target.value })}
                placeholder="Ruwan"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_last_name')}</label>
              <input
                type="text"
                required
                value={editingPromoter.lastName || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, lastName: e.target.value })}
                placeholder="Samaraweera"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_institute')}</label>
              <input
                type="text"
                value={editingPromoter.affiliatedInstitute || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, affiliatedInstitute: e.target.value })}
                placeholder="Apex Commerce Club"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_referral_code')}</label>
              <input
                type="text"
                required
                value={editingPromoter.referralCode || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, referralCode: e.target.value.toUpperCase() })}
                placeholder="RUWAN10"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-blue-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_mobile_no')}</label>
              <input
                type="text"
                required
                value={editingPromoter.mobileNo || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, mobileNo: e.target.value })}
                placeholder="0771234567"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_whatsapp_no')}</label>
              <input
                type="text"
                value={editingPromoter.whatsappNo || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, whatsappNo: e.target.value })}
                placeholder="+94771234567"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_email_addr')}</label>
              <input
                type="email"
                required
                value={editingPromoter.email || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, email: e.target.value })}
                placeholder="partner@example.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{t('promo_commission_rate')}</label>
              <input
                type="number"
                required
                min="1"
                max="100"
                value={editingPromoter.commissionRate || ''}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, commissionRate: e.target.value })}
                placeholder="10"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editingPromoter.isActive !== false}
                onChange={(e) => setEditingPromoter({ ...editingPromoter, isActive: e.target.checked })}
                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span className="text-xs font-bold text-slate-700">{t('promo_active_partner_status')}</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/60">
            <button
              type="button"
              onClick={() => setEditingPromoter(null)}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              {t('cancel') || 'Cancel'}
            </button>
            <button
              type="submit"
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2 text-xs font-bold rounded-xl transition cursor-pointer border-0 shadow-xs"
            >
              {t('save_partner_profile') || 'Save Partner Profile'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div>
            <p className="text-xs font-bold text-slate-800">{t('promoter_registry_title') || 'Promoter & Affiliate Partner Registry'}</p>
            <p className="text-[11px] text-slate-500">
              {t('active_promoters') || 'Active Promoters'}: <strong className="text-emerald-700 font-mono">{activePromotersCount} / 2</strong> ({t('free_tier_limit') || 'Free Tier Limit'})
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (checkFreeTierLimit('promoter')) {
                setEditingPromoter({ isNew: true, customId: '', isActive: true, commissionRate: 10 });
              }
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-3xs border-0"
          >
            <Plus className="w-4 h-4" /> {t('register_new_promoter') || 'Register New Promoter Partner'}
          </button>
        </div>
      )}

      {/* Promoters List */}
      <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden shadow-2xs">
        {filteredPromoters.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Award className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-medium">{t('no_promoters_found') || 'No referral promoter partners found.'}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredPromoters.map(p => {
              const trackingLogs = (db.referralTracking || []).filter(t => t.promoterId === p.id && t.status !== 'CANCELLED');
              const revenueDriven = trackingLogs.reduce((acc, t) => acc + t.orderTotal, 0);

              return (
                <div key={p.id} className="p-4 hover:bg-slate-50/60 transition space-y-3">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-sm uppercase shrink-0">
                        {p.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-extrabold text-slate-900">{p.name}</h4>
                          {p.customId && (
                            <span className="bg-emerald-700 text-white font-mono text-[9px] px-2 py-0.5 rounded-md font-bold" title="Custom Business ID">
                              {p.customId}
                            </span>
                          )}
                          <span className="font-mono font-black text-[10px] px-2 py-0.5 bg-blue-50 text-blue-800 rounded border border-blue-200">
                            {p.referralCode}
                          </span>
                          <span className="bg-slate-100 text-slate-400 font-mono text-[9px] px-1.5 py-0.5 rounded-md" title={`System ID: ${p.id}`}>
                            {p.id.length > 14 ? `${p.id.slice(0, 10)}…` : p.id}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1 flex-wrap">
                          <span>{t('promo_mobile_short')} <strong className="text-slate-800">{p.mobileNo || 'N/A'}</strong></span>
                          <span>{t('promo_commission_short')} <strong className="text-emerald-700">{p.commissionRate}%</strong></span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{t('promo_revenue_driven')}</span>
                        <span className="text-xs font-black text-emerald-800">LKR {revenueDriven.toLocaleString()}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedPromoterForDetails(p)}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5 text-emerald-700" /> {t('promo_history_btn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPromoter(p)}
                        className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition cursor-pointer border-0"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
