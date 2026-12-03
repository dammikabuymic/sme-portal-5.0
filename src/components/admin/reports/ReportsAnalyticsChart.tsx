import React from 'react';
import { StoreDatabase, Order, Product, LocalizedString } from '../../../types';
import { ReportMainCategory, ReportSubCategory, getSubCategoryLabel } from './reportsUtils';
import { BarChart3, TrendingUp, PackageCheck, DollarSign } from 'lucide-react';

interface ReportsAnalyticsChartProps {
  mainCategory: ReportMainCategory;
  subCategory: ReportSubCategory;
  filteredOrders: Order[];
  filteredProducts: Product[];
  db: StoreDatabase;
  activeLanguage: string;
  renderLocal: (str: string | LocalizedString | undefined) => string;
  t?: (key: string) => string;
}

export const ReportsAnalyticsChart: React.FC<ReportsAnalyticsChartProps> = ({
  mainCategory,
  subCategory,
  filteredOrders,
  filteredProducts,
  db,
  activeLanguage,
  renderLocal,
  t = (k) => k
}) => {
  // Generate context-aware column chart items based on active subCategory
  const getChartData = () => {
    // 1. Operational Sub-categories
    if (subCategory === 'ops_courier_manifest') {
      const courierMap: Record<string, number> = {};
      filteredOrders.forEach(o => {
        const c = o.courier || 'PromptX Courier';
        courierMap[c] = (courierMap[c] || 0) + 1;
      });
      const entries = Object.entries(courierMap);
      if (entries.length === 0) return [{ label: t('reports_chart_no_orders'), value: 0, formatted: `0 ${t('reports_orders_lowercase')}`, color: 'bg-slate-400' }];
      return entries.map(([name, count]) => ({
        label: name.replace(' Courier', ''),
        value: count,
        formatted: `${count} ${t('reports_orders_lowercase')}`,
        color: 'bg-indigo-600 hover:bg-indigo-700'
      }));
    }

    if (subCategory === 'ops_stock_levels') {
      const categories = db.categories || [];
      const catVal = categories.map(cat => {
        const prods = (db.products || []).filter(p => p.categoryId === cat.id);
        const val = prods.reduce((sum, p) => sum + (p.price * (p.stock ?? 0)), 0);
        return {
          label: renderLocal(cat.name) || t('reports_general_cat'),
          value: val,
          formatted: `Rs. ${val.toLocaleString()}`,
          color: 'bg-emerald-600 hover:bg-emerald-700'
        };
      });
      return catVal.length > 0 ? catVal.slice(0, 5) : [{ label: t('reports_stock_label'), value: 1, formatted: 'Rs. 0', color: 'bg-emerald-600' }];
    }

    if (subCategory === 'ops_cod_collection') {
      const codOrders = filteredOrders.filter(o => (o.paymentMethod || 'cod').toLowerCase() === 'cod');
      const remitted = codOrders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + o.total, 0);
      const inTransit = codOrders.filter(o => o.payment_status !== 'paid').reduce((s, o) => s + o.total, 0);
      return [
        { label: t('reports_remitted_to_bank'), value: remitted, formatted: `Rs. ${remitted.toLocaleString()}`, color: 'bg-emerald-600 hover:bg-emerald-700' },
        { label: t('reports_in_courier_custody'), value: inTransit, formatted: `Rs. ${inTransit.toLocaleString()}`, color: 'bg-amber-500 hover:bg-amber-600' }
      ];
    }

    // 2. Management Sub-categories
    if (subCategory === 'mgmt_top_products') {
      const prodStats = (db.products || []).map(p => {
        let rev = 0;
        filteredOrders.forEach(o => {
          (o.items || []).forEach(it => {
            if (it.productId === p.id) rev += (it.price * it.quantity);
          });
        });
        return { label: renderLocal(p.name), value: rev, formatted: `Rs. ${rev.toLocaleString()}`, color: 'bg-indigo-600 hover:bg-indigo-700' };
      }).sort((a, b) => b.value - a.value).slice(0, 5);

      return prodStats.length > 0 ? prodStats : [{ label: t('reports_products_label'), value: 0, formatted: 'Rs. 0', color: 'bg-indigo-600' }];
    }

    if (subCategory === 'mgmt_demand_areas') {
      const distMap: Record<string, number> = {};
      filteredOrders.forEach(o => {
        const d = o.district || 'Colombo';
        distMap[d] = (distMap[d] || 0) + 1;
      });
      const topDistricts = Object.entries(distMap).map(([d, count]) => ({
        label: d,
        value: count,
        formatted: `${count} ${t('reports_orders_lowercase')}`,
        color: 'bg-teal-600 hover:bg-teal-700'
      })).sort((a, b) => b.value - a.value).slice(0, 5);

      return topDistricts.length > 0 ? topDistricts : [{ label: 'Colombo', value: 0, formatted: `0 ${t('reports_orders_lowercase')}`, color: 'bg-teal-600' }];
    }

    if (subCategory === 'mgmt_promotions') {
      const promoOrders = filteredOrders.filter(o => !!o.couponCode);
      const regularOrders = filteredOrders.filter(o => !o.couponCode);
      const promoRev = promoOrders.reduce((s, o) => s + o.total, 0);
      const regularRev = regularOrders.reduce((s, o) => s + o.total, 0);
      return [
        { label: t('reports_coupon_orders'), value: promoRev, formatted: `Rs. ${promoRev.toLocaleString()}`, color: 'bg-emerald-600 hover:bg-emerald-700' },
        { label: t('reports_standard_orders'), value: regularRev, formatted: `Rs. ${regularRev.toLocaleString()}`, color: 'bg-indigo-600 hover:bg-indigo-700' }
      ];
    }

    // 3. Financial Sub-categories
    if (subCategory === 'fin_tax_ledger') {
      const totalShipping = filteredOrders.reduce((s, o) => s + (o.shippingFee ?? 350), 0);
      const gross = filteredOrders.reduce((s, o) => s + o.total, 0);
      const netProducts = Math.max(0, gross - totalShipping);
      return [
        { label: t('reports_gross_turnover'), value: gross, formatted: `Rs. ${gross.toLocaleString()}`, color: 'bg-emerald-600 hover:bg-emerald-700' },
        { label: t('reports_net_product_sales'), value: netProducts, formatted: `Rs. ${netProducts.toLocaleString()}`, color: 'bg-indigo-600 hover:bg-indigo-700' },
        { label: t('reports_shipping_portion'), value: totalShipping, formatted: `Rs. ${totalShipping.toLocaleString()}`, color: 'bg-amber-600 hover:bg-amber-700' }
      ];
    }

    if (subCategory === 'fin_reconciliation_upload') {
      const bankOrders = filteredOrders.filter(o => (o.paymentMethod || '').toLowerCase().includes('bank'));
      const verified = bankOrders.filter(o => o.payment_status === 'paid' || o.payment_status === 'verified').length;
      const pending = bankOrders.length - verified;
      return [
        { label: t('reports_verified_receipts'), value: verified, formatted: `${verified} ${t('reports_slips_unit')}`, color: 'bg-emerald-600 hover:bg-emerald-700' },
        { label: t('reports_pending_verification'), value: pending, formatted: `${pending} ${t('reports_slips_unit')}`, color: 'bg-amber-500 hover:bg-amber-600' }
      ];
    }

    // Fallbacks per main category
    if (mainCategory === 'operational') {
      const statuses = [
        { key: 'pending', label: t('reports_status_pending'), color: 'bg-amber-500 hover:bg-amber-600' },
        { key: 'processing', label: t('reports_status_processing'), color: 'bg-blue-500 hover:bg-blue-600' },
        { key: 'shipped', label: t('reports_status_shipped'), color: 'bg-indigo-500 hover:bg-indigo-600' },
        { key: 'delivered', label: t('reports_status_delivered'), color: 'bg-emerald-500 hover:bg-emerald-600' }
      ];
      return statuses.map(st => {
        const count = filteredOrders.filter(o => (o.fulfillment_status || 'pending').toLowerCase() === st.key).length;
        return { label: st.label, value: count, formatted: `${count} ${t('reports_orders_lowercase')}`, color: st.color };
      });
    }

    if (mainCategory === 'management') {
      const categories = db.categories || [];
      return categories.slice(0, 5).map(cat => {
        const prods = (db.products || []).filter(p => p.categoryId === cat.id).map(p => p.id);
        let rev = 0;
        filteredOrders.forEach(o => {
          (o.items || []).forEach(it => {
            if (prods.includes(it.productId)) rev += (it.price * it.quantity);
          });
        });
        return {
          label: renderLocal(cat.name) || t('reports_general_cat'),
          value: rev,
          formatted: `Rs. ${rev.toLocaleString()}`,
          color: 'bg-indigo-600 hover:bg-indigo-700'
        };
      });
    }

    // Financial Default: Revenue by Payment Method
    let codRev = 0;
    let bankRev = 0;
    let cardRev = 0;
    filteredOrders.forEach(o => {
      const method = (o.paymentMethod || 'cod').toLowerCase();
      if (method.includes('bank')) bankRev += o.total;
      else if (method.includes('card') || method.includes('online')) cardRev += o.total;
      else codRev += o.total;
    });

    return [
      { label: t('reports_cod_cash'), value: codRev, formatted: `Rs. ${codRev.toLocaleString()}`, color: 'bg-amber-600 hover:bg-amber-700' },
      { label: t('reports_bank_transfer_label'), value: bankRev, formatted: `Rs. ${bankRev.toLocaleString()}`, color: 'bg-indigo-600 hover:bg-indigo-700' },
      { label: t('reports_card_payment_label'), value: cardRev, formatted: `Rs. ${cardRev.toLocaleString()}`, color: 'bg-teal-600 hover:bg-teal-700' }
    ];
  };

  const dataPoints = getChartData();
  const maxValue = Math.max(...dataPoints.map(d => d.value), 1);

  const chartIcon = mainCategory === 'operational'
    ? <PackageCheck className="w-4 h-4 text-emerald-600" />
    : mainCategory === 'management'
    ? <TrendingUp className="w-4 h-4 text-indigo-600" />
    : <DollarSign className="w-4 h-4 text-teal-600" />;

  const mainCatLabel = mainCategory === 'operational'
    ? t('reports_cat_operational')
    : mainCategory === 'management'
    ? t('reports_cat_management')
    : t('reports_cat_financial');

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 font-sans no-print">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-slate-100/80">
            {chartIcon}
          </div>
          <div>
            <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm">
              {mainCatLabel} — {getSubCategoryLabel(subCategory, activeLanguage)}
            </h4>
            <p className="text-[10px] text-slate-500">{t('reports_chart_subtitle')}</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>{t('reports_column_analytics_graph')}</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className={`h-44 flex items-end justify-around gap-3 sm:gap-4 pt-6 pb-2 px-2 border-b border-slate-100 ${dataPoints.length >= 4 ? 'min-w-[340px]' : ''}`}>
          {dataPoints.map((item, idx) => {
            const heightPercent = Math.max(8, Math.round((item.value / maxValue) * 100));
            return (
              <div key={idx} className="flex-1 min-w-[44px] flex flex-col items-center h-full justify-end group relative">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] font-mono px-2 py-1 rounded shadow-lg pointer-events-none z-10 max-w-[80vw] whitespace-normal sm:whitespace-nowrap text-center">
                  {item.label}: {item.formatted}
                </div>
                <span className="text-[9px] font-mono font-bold text-slate-600 mb-1 whitespace-nowrap text-center">
                  {item.value > 1000 ? `${(item.value / 1000).toFixed(1)}k` : item.value}
                </span>
                <div 
                  className={`w-full max-w-[48px] ${item.color} rounded-t-lg transition-all duration-300 shadow-2xs group-hover:shadow-md cursor-pointer`}
                  style={{ height: `${heightPercent}%` }}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:justify-around gap-2 sm:gap-4 pt-2">
        {dataPoints.map((item, idx) => (
          <div key={idx} className="sm:flex-1 min-w-0 text-center">
            <p className="text-[10px] font-bold text-slate-700 break-words" title={item.label}>
              {item.label}
            </p>
            <p className="text-[9px] font-mono text-slate-400 font-semibold break-words">{item.formatted}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
