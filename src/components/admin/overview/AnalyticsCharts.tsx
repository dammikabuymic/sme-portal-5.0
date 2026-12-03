import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell } from 'recharts';
import { getT } from '../adminHelpers';

interface AnalyticsChartsProps {
  salesTrendData: any[];
  topProductsData: any[];
  revenueTimeframe: '7d' | '30d';
  activeLanguage: 'en' | 'si' | 'ta';
  setActiveTab: (tab: any) => void;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  salesTrendData,
  topProductsData,
  revenueTimeframe,
  activeLanguage,
  setActiveTab,
}) => {
  const t = getT(activeLanguage);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      {/* GRAPH 1: REAL SALES & REVENUE CHRONOLOGY */}
      <div 
        onClick={() => setActiveTab('orders')}
        className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500/20 transition group text-left"
        title="Click to view full chronological order history"
      >
        <div className="flex flex-col sm:flex-row justify-between items-center text-center sm:text-left gap-2 mb-3 sm:mb-4">
          <div className="min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition">
                {t('revenue_order_chronology')} ({revenueTimeframe === '7d' ? t('days_7') : t('days_30')})
              </h4>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-600 transition shrink-0" />
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400">{t('y_axis_revenue_x_axis_date')}</p>
          </div>
          <span className="text-[9px] sm:text-[10px] bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg font-bold font-mono shrink-0">{t('live_database')}</span>
        </div>
        <div className="w-full h-[210px] sm:h-[260px]">
          {salesTrendData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 font-sans text-center">{t('no_sales_recorded_yet')}</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrendData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <defs>
                   <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#059669" stopOpacity={0.3}/>
                     <stop offset="95%" stopColor="#059669" stopOpacity={0.0}/>
                   </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="dateDisplay" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={10} tickFormatter={(val) => `Rs.${val}`} width={48} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '12px' }} formatter={(val: any) => [`Rs. ${Number(val).toLocaleString()}`, t('total_revenue')]} />
                <Area type="monotone" dataKey="total" stroke="#059669" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSales)" name="Revenue (Rs.)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* GRAPH 2: TOP DEMANDING & REVENUE-GENERATING INDIVIDUAL PRODUCTS */}
      <div 
        onClick={() => setActiveTab('products')}
        className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs cursor-pointer hover:border-emerald-500/20 transition group text-left"
        title="Click to manage catalog products"
      >
        <div className="flex flex-col sm:flex-row justify-between items-center text-center sm:text-left gap-2 mb-3 sm:mb-4">
          <div className="min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition">
                {t('top_demanding_products_title')}
              </h4>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-600 transition shrink-0" />
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400">{t('top_products_perf_subtitle')}</p>
          </div>
          <span className="text-[9px] sm:text-[10px] bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg font-bold font-mono shrink-0">{t('top_products')}</span>
        </div>
        <div className="w-full h-[210px] sm:h-[260px]">
          {topProductsData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 text-center">{t('no_active_products_found')}</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProductsData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickFormatter={(val) => val ? (val.length > 12 ? val.slice(0, 10) + '...' : val) : ''} />
                <YAxis stroke="#94a3b8" fontSize={10} tickFormatter={(val) => `Rs.${val}`} width={48} />
                <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '12px' }} formatter={(val: any) => [`Rs. ${Number(val).toLocaleString()}`, t('revenue_generated')]} />
                <Bar dataKey="revenue" fill="#10b981" radius={[8, 8, 0, 0]} name="Revenue (Rs.)">
                  {topProductsData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#047857' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
