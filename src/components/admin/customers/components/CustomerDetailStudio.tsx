import React from 'react';
import { 
  ArrowLeft, MessageSquare, Mail, Edit2, ShieldAlert,
  Receipt, CreditCard, ShoppingBag, Gift
} from 'lucide-react';
import { StoreDatabase, Customer, Order, Product } from '../../../../types';
import { CustomerHeroHeaderCard } from './studio/CustomerHeroHeaderCard';
import { CustomerOrdersTab } from './studio/CustomerOrdersTab';
import { CustomerPaymentPatternTab } from './studio/CustomerPaymentPatternTab';
import { CustomerTopProductsTab } from './studio/CustomerTopProductsTab';
import { CustomerCrmPromosTab } from './studio/CustomerCrmPromosTab';

interface CustomerDetailStudioProps {
  cust: Customer;
  db: StoreDatabase;
  onBack: () => void;
  onOpenWhatsApp: (cust: Customer) => void;
  onEditCustomer: (cust: Customer) => void;
  onToggleBlacklist: (cust: Customer) => void;
  activeDetailTab: 'orders' | 'payment_pattern' | 'top_products' | 'crm_promos';
  setActiveDetailTab: (tab: 'orders' | 'payment_pattern' | 'top_products' | 'crm_promos') => void;
  setActiveInvoiceOrder: (order: Order) => void;
  promoValueInput: number;
  setPromoValueInput: (val: number) => void;
  promoTypeInput: 'percentage' | 'fixed';
  setPromoTypeInput: (val: 'percentage' | 'fixed') => void;
  promoCodeInput: string;
  setPromoCodeInput: (val: string) => void;
  onGeneratePromo: (cust: Customer) => void;
  newCrmNote: string;
  setNewCrmNote: (note: string) => void;
  onSaveCrmNote: () => void;
  getWhatsAppLink: (phone?: string, text?: string) => string;
  onMobileChangeDecision?: (cust: Customer, action: 'approve_apply' | 'approve_unlock' | 'reject' | 'lock' | 'clear' | 'reset') => void;
  activeLanguage?: 'en' | 'si' | 'ta';
  storeTitle?: string;
  t?: (key: string) => string;
}

export function CustomerDetailStudio({
  cust,
  db,
  onBack,
  onOpenWhatsApp,
  onEditCustomer,
  onToggleBlacklist,
  activeDetailTab,
  setActiveDetailTab,
  setActiveInvoiceOrder,
  promoValueInput,
  setPromoValueInput,
  promoTypeInput,
  setPromoTypeInput,
  promoCodeInput,
  setPromoCodeInput,
  onGeneratePromo,
  newCrmNote,
  setNewCrmNote,
  onSaveCrmNote,
  onMobileChangeDecision,
  activeLanguage = 'en',
  storeTitle = 'Store',
  t = (k: string) => k
}: CustomerDetailStudioProps) {
  const allOrders = db.orders || [];
  const custOrders = allOrders.filter(o => o.customerPhone === cust.phone || o.customerEmail === cust.email);
  const completedOrders = custOrders.filter(o => o.status !== 'cancelled');
  const totalLTV = completedOrders.reduce((sum, o) => sum + o.total, 0);
  const avgOrderValue = completedOrders.length > 0 ? Math.round(totalLTV / completedOrders.length) : 0;
  const isVIP = totalLTV >= 15000 || completedOrders.length >= 3;

  let riskScore = 0;
  const cancels = custOrders.filter(o => o.status === 'cancelled').length;
  const returned = custOrders.filter(o => (o.fulfillment_status as any) === 'returned' || (o.fulfillment_status as any) === 'refunded').length;
  riskScore += cancels * 15 + returned * 30;
  if (cust.isBlacklisted) riskScore = 100;
  riskScore = Math.min(100, riskScore);

  const codOrdersCount = custOrders.filter(o => o.paymentMethod === 'cod').length;
  const bankOrdersCount = custOrders.filter(o => o.paymentMethod === 'bank_transfer').length;
  const cardOrdersCount = custOrders.filter(o => o.paymentMethod === 'card').length;
  const totalMethodOrders = custOrders.length || 1;
  const codPct = Math.round((codOrdersCount / totalMethodOrders) * 100);
  const bankPct = Math.round((bankOrdersCount / totalMethodOrders) * 100);
  const cardPct = Math.round((cardOrdersCount / totalMethodOrders) * 100);

  const productPurchaseMap: Record<string, { product: Product | null; title: string; qty: number; totalSpend: number; lastDate: string }> = {};

  custOrders.forEach(ord => {
    (ord.items || []).forEach(item => {
      const prod = db.products.find(p => p.id === item.productId);
      const rawName = typeof item.name === 'string'
        ? item.name
        : ((item.name as any)?.[activeLanguage] || (item.name as any)?.en || t('cust_generic_product'));
      const pTitle = prod
        ? (typeof prod.name === 'string' ? prod.name : (prod.name?.[activeLanguage] || prod.name?.en || rawName))
        : rawName;
      const key = String(item.productId || pTitle);

      if (!productPurchaseMap[key]) {
        productPurchaseMap[key] = {
          product: prod || null,
          title: pTitle,
          qty: 0,
          totalSpend: 0,
          lastDate: ord.createdAt
        };
      }
      productPurchaseMap[key].qty += item.quantity || 1;
      productPurchaseMap[key].totalSpend += (item.price || 0) * (item.quantity || 1);
      if (new Date(ord.createdAt).getTime() > new Date(productPurchaseMap[key].lastDate).getTime()) {
        productPurchaseMap[key].lastDate = ord.createdAt;
      }
    });
  });

  const topDemandingProducts = Object.values(productPurchaseMap).sort((a, b) => b.qty - a.qty);

  return (
    <div className="space-y-6 animate-fade-in text-left font-sans">
      {/* PAGE BACK BAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-2 cursor-pointer shadow-xs border-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('cust_back_to_dir')}</span>
          </button>
          <div className="h-6 w-px bg-slate-200 hidden md:block" />
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">{t('cust_studio_subtitle')}</span>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              {cust.name || t('cust_client_profile_fallback')}
              {cust.isBlacklisted ? (
                <span className="bg-rose-100 text-rose-700 text-[9px] font-black px-2 py-0.5 rounded-md uppercase border border-rose-200">
                  {t('cust_blocked_account')}
                </span>
              ) : isVIP ? (
                <span className="bg-indigo-100 text-indigo-800 text-[9px] font-black px-2 py-0.5 rounded-md uppercase border border-indigo-200">
                  {t('cust_vip_partner')}
                </span>
              ) : (
                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-md border border-emerald-200">
                  {t('cust_active_client')}
                </span>
              )}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          {cust.phone && (
            <button
              onClick={() => onOpenWhatsApp(cust)}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 shadow-xs"
            >
              <MessageSquare className="w-3.5 h-3.5" /> {t('cust_wa_direct')}
            </button>
          )}
          {cust.email && (
            <a
              href={`mailto:${cust.email}?subject=${encodeURIComponent(`${t('cust_email_subject_prefix')} ${storeTitle}`)}`}
              className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-3xs"
            >
              <Mail className="w-3.5 h-3.5 text-slate-500" /> {t('cust_email_client')}
            </a>
          )}
          <button
            onClick={() => onEditCustomer(cust)}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0"
          >
            <Edit2 className="w-3.5 h-3.5" /> {t('cust_edit_title')}
          </button>
          <button
            onClick={() => onToggleBlacklist(cust)}
            className={`text-xs font-bold px-3 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 ${
              cust.isBlacklisted ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" /> {cust.isBlacklisted ? t('cust_unblock_btn') : t('cust_block_btn')}
          </button>
        </div>
      </div>

      {/* HERO HEADER CARD */}
      <CustomerHeroHeaderCard
        cust={cust}
        isVIP={isVIP}
        totalLTV={totalLTV}
        avgOrderValue={avgOrderValue}
        completedOrdersCount={completedOrders.length}
        riskScore={riskScore}
        onMobileChangeDecision={onMobileChangeDecision}
        t={t}
      />

      {/* SUB-TABS */}
      <div className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveDetailTab('orders')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer border flex items-center gap-2 ${
              activeDetailTab === 'orders' 
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs' 
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
          >
            <Receipt className="w-3.5 h-3.5 text-emerald-400" /> {t('cust_tab_orders')} ({custOrders.length})
          </button>
          <button
            onClick={() => setActiveDetailTab('payment_pattern')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer border flex items-center gap-2 ${
              activeDetailTab === 'payment_pattern' 
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs' 
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-indigo-400" /> {t('cust_tab_payment_pattern')}
          </button>
          <button
            onClick={() => setActiveDetailTab('top_products')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer border flex items-center gap-2 ${
              activeDetailTab === 'top_products' 
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs' 
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-400" /> {t('cust_tab_top_products')} ({topDemandingProducts.length})
          </button>
          <button
            onClick={() => setActiveDetailTab('crm_promos')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer border flex items-center gap-2 ${
              activeDetailTab === 'crm_promos' 
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs' 
                : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-teal-400" /> {t('cust_tab_crm_promos')}
          </button>
        </div>

        <div className="p-6">
          {activeDetailTab === 'orders' && (
            <CustomerOrdersTab
              custOrders={custOrders}
              setActiveInvoiceOrder={setActiveInvoiceOrder}
              t={t}
            />
          )}

          {activeDetailTab === 'payment_pattern' && (
            <CustomerPaymentPatternTab
              codOrdersCount={codOrdersCount}
              codPct={codPct}
              bankOrdersCount={bankOrdersCount}
              bankPct={bankPct}
              cardOrdersCount={cardOrdersCount}
              cardPct={cardPct}
              t={t}
            />
          )}

          {activeDetailTab === 'top_products' && (
            <CustomerTopProductsTab
              topDemandingProducts={topDemandingProducts}
              t={t}
            />
          )}

          {activeDetailTab === 'crm_promos' && (
            <CustomerCrmPromosTab
              cust={cust}
              promoValueInput={promoValueInput}
              setPromoValueInput={setPromoValueInput}
              promoTypeInput={promoTypeInput}
              setPromoTypeInput={setPromoTypeInput}
              onGeneratePromo={onGeneratePromo}
              newCrmNote={newCrmNote}
              setNewCrmNote={setNewCrmNote}
              onSaveCrmNote={onSaveCrmNote}
              t={t}
            />
          )}
        </div>
      </div>
    </div>
  );
}
