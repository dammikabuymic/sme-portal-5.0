import React, { useState } from 'react';
import { 
  DollarSign, 
  ShoppingBag, 
  Truck, 
  Briefcase, 
  ChevronDown, 
  ChevronUp, 
  TrendingUp, 
  Percent, 
  Package, 
  Users, 
  CreditCard,
  Sparkles
} from 'lucide-react';
import { Order } from '../../../types';

interface ReportsMetricsSummaryProps {
  totalGrossRevenue: number;
  totalOrdersCount: number;
  fulfillmentRate: number;
  avgOrderValue: number;
  filteredOrders?: Order[];
  t?: (key: string) => string;
}

export const ReportsMetricsSummary: React.FC<ReportsMetricsSummaryProps> = ({
  totalGrossRevenue,
  totalOrdersCount,
  fulfillmentRate,
  avgOrderValue,
  filteredOrders = [],
  t = (k) => k
}) => {
  const [showExecutiveBreakdown, setShowExecutiveBreakdown] = useState(false);

  // Calculate advanced metrics
  const totalDiscounts = filteredOrders.reduce((sum, o) => sum + ((o as any).discountAmount || (o as any).discount || 0), 0);
  const totalShipping = filteredOrders.reduce((sum, o) => sum + ((o as any).shippingCost || (o as any).deliveryFee || 0), 0);
  const netSales = Math.max(0, totalGrossRevenue - totalDiscounts - totalShipping);

  const codOrders = filteredOrders.filter(o => (o.paymentMethod || 'cod').toLowerCase() === 'cod');
  const codRevenue = codOrders.reduce((sum, o) => sum + o.total, 0);
  const codShare = totalGrossRevenue > 0 ? Math.round((codRevenue / totalGrossRevenue) * 100) : 0;

  const totalUnitsSold = filteredOrders.reduce((sum, o) => {
    return sum + (o.items || []).reduce((itemSum, item) => itemSum + item.quantity, 0);
  }, 0);
  const unitsPerTransaction = totalOrdersCount > 0 ? (totalUnitsSold / totalOrdersCount).toFixed(1) : '0.0';

  // Customer cohort (repeat buyer rate)
  const customerOrderCounts: Record<string, number> = {};
  filteredOrders.forEach(o => {
    const key = o.customerPhone || o.customerName.toLowerCase().trim();
    if (key) {
      customerOrderCounts[key] = (customerOrderCounts[key] || 0) + 1;
    }
  });
  const uniqueCustomers = Object.keys(customerOrderCounts).length;
  const repeatCustomers = Object.values(customerOrderCounts).filter(c => c > 1).length;
  const repeatCustomerRate = uniqueCustomers > 0 ? Math.round((repeatCustomers / uniqueCustomers) * 100) : 0;

  return (
    <div className="space-y-3 font-sans no-print text-left">
      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('reports_kpi_gross_turnover')}</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5 font-mono break-words">Rs. {totalGrossRevenue.toLocaleString()}</h3>
            <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 px-1.5 py-0.5 rounded mt-1 inline-block">{t('reports_kpi_verified_db')}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('reports_kpi_order_count')}</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5 font-mono break-words">{totalOrdersCount} {t('reports_kpi_orders_unit')}</h3>
            <span className="text-[10px] text-indigo-800 font-bold bg-indigo-50 px-1.5 py-0.5 rounded mt-1 inline-block">{totalUnitsSold} {t('reports_kpi_units_sold')}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-800 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('reports_kpi_fulfillment')}</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5 font-mono">{fulfillmentRate}%</h3>
            <span className="text-[10px] text-teal-800 font-bold bg-teal-50 px-1.5 py-0.5 rounded mt-1 inline-block">{t('reports_kpi_shipped_delivered')}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('reports_kpi_aov')}</p>
            <h3 className="text-xl font-black text-slate-900 mt-0.5 font-mono break-words">Rs. {avgOrderValue.toLocaleString()}</h3>
            <span className="text-[10px] text-amber-800 font-bold bg-amber-50 px-1.5 py-0.5 rounded mt-1 inline-block">{unitsPerTransaction} {t('reports_kpi_units_per_order')}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Toggle Button for Executive E-Commerce Breakdown */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowExecutiveBreakdown(!showExecutiveBreakdown)}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>{showExecutiveBreakdown ? t('reports_hide_exec_breakdown') : t('reports_view_exec_breakdown')}</span>
          {showExecutiveBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expandable Executive Breakdown Matrix */}
      {showExecutiveBreakdown && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-6 rounded-3xl border border-slate-800 shadow-md space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">{t('reports_exec_intelligence_tag')}</span>
                <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold">{t('reports_enterprise_analytics_tag')}</span>
              </div>
              <h4 className="text-base font-bold text-white mt-1">{t('reports_direct_profit_title')}</h4>
            </div>
            <span className="text-xs text-slate-400 font-mono">{t('reports_ledger_audit_across')} {filteredOrders.length} {t('reports_orders_lowercase')}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                <DollarSign className="w-3 h-3 text-emerald-400" /> {t('reports_net_product_sales')}
              </span>
              <p className="text-base font-black text-white font-mono">Rs. {netSales.toLocaleString()}</p>
              <p className="text-[9px] text-slate-400">{t('reports_excl_shipping_disc')}</p>
            </div>

            <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                <Percent className="w-3 h-3 text-rose-400" /> {t('reports_discounts_awarded')}
              </span>
              <p className="text-base font-black text-rose-300 font-mono">Rs. {totalDiscounts.toLocaleString()}</p>
              <p className="text-[9px] text-slate-400">{t('reports_coupons_cart_offers')}</p>
            </div>

            <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                <Truck className="w-3 h-3 text-teal-400" /> {t('reports_shipping_collected')}
              </span>
              <p className="text-base font-black text-teal-300 font-mono">Rs. {totalShipping.toLocaleString()}</p>
              <p className="text-[9px] text-slate-400">{t('reports_courier_pass_through')}</p>
            </div>

            <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                <Users className="w-3 h-3 text-indigo-400" /> {t('reports_repeat_buyer_rate')}
              </span>
              <p className="text-base font-black text-indigo-300 font-mono">{repeatCustomerRate}%</p>
              <p className="text-[9px] text-slate-400">{repeatCustomers} {t('reports_of_word')} {uniqueCustomers} {t('reports_buyers_word')}</p>
            </div>

            <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                <CreditCard className="w-3 h-3 text-amber-400" /> {t('reports_cod_vs_prepaid')}
              </span>
              <p className="text-base font-black text-amber-300 font-mono">{codShare}% {t('reports_cod_suffix')}</p>
              <p className="text-[9px] text-slate-400">{100 - codShare}% {t('reports_bank_direct_suffix')}</p>
            </div>

            <div className="p-3.5 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block flex items-center gap-1">
                <Package className="w-3 h-3 text-purple-400" /> {t('reports_basket_depth_upt')}
              </span>
              <p className="text-base font-black text-purple-300 font-mono">{unitsPerTransaction} {t('reports_items_word')}</p>
              <p className="text-[9px] text-slate-400">{t('reports_avg_units_per_tx')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
