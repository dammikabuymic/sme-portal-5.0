import React from 'react';
import { Search, Calendar, Filter } from 'lucide-react';
import { sriLankanDistricts } from './reportsUtils';

interface ReportsFiltersBarProps {
  timeframe: 'today' | '7days' | '30days' | 'this_month' | 'ytd' | 'custom' | 'all';
  setTimeframe: (val: any) => void;
  customStartDate: string;
  setCustomStartDate: (val: string) => void;
  customEndDate: string;
  setCustomEndDate: (val: string) => void;
  districtFilter: string;
  setDistrictFilter: (val: string) => void;
  paymentFilter: string;
  setPaymentFilter: (val: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  setCurrentPage: (p: number) => void;
  t?: (key: string) => string;
  activeLanguage?: string;
}

export const ReportsFiltersBar: React.FC<ReportsFiltersBarProps> = ({
  timeframe,
  setTimeframe,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  districtFilter,
  setDistrictFilter,
  paymentFilter,
  setPaymentFilter,
  searchQuery,
  setSearchQuery,
  setCurrentPage,
  t = (k: string) => k,
  activeLanguage = 'en'
}) => {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 no-print font-sans text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Timeframe selector */}
        <div>
          <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-emerald-600" /> {t('time_horizon') || 'Time Horizon'}
          </label>
          <select
            value={timeframe}
            onChange={(e) => { setTimeframe(e.target.value as any); setCurrentPage(1); }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
          >
            <option value="today">{t('time_today') || "Today's Transactions"}</option>
            <option value="7days">{t('time_7days') || "Last 7 Days"}</option>
            <option value="30days">{t('time_30days') || "Last 30 Days (Standard)"}</option>
            <option value="this_month">{t('time_this_month') || "This Calendar Month"}</option>
            <option value="ytd">{t('time_ytd') || "Year to Date (YTD)"}</option>
            <option value="custom">{t('time_custom') || "Custom Date Range..."}</option>
            <option value="all">{t('time_all') || "All Historical Records"}</option>
          </select>
        </div>

        {/* District Filter */}
        <div>
          <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
            <Filter className="w-3 h-3 text-emerald-600" /> {t('district_region') || 'District Region'}
          </label>
          <select
            value={districtFilter}
            onChange={(e) => { setDistrictFilter(e.target.value); setCurrentPage(1); }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
          >
            <option value="all">{t('all_districts') || 'All 25 Districts'}</option>
            {sriLankanDistricts.map(d => (
              <option key={d} value={d}>{d} {t('district') || 'District'}</option>
            ))}
          </select>
        </div>

        {/* Payment Filter */}
        <div>
          <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
            <Filter className="w-3 h-3 text-emerald-600" /> {t('payment_gateway_filter') || 'Payment Gateway / Type'}
          </label>
          <select
            value={paymentFilter}
            onChange={(e) => { setPaymentFilter(e.target.value); setCurrentPage(1); }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
          >
            <option value="all">{t('all_payment_channels') || 'All Payment Channels'}</option>
            <option value="cod">{t('cod') || 'Cash on Delivery (COD)'}</option>
            <option value="bank_transfer">{t('bank_transfer') || 'Direct Bank Transfer'}</option>
            <option value="card">{t('credit_card') || 'PayHere / Credit Card'}</option>
            <option value="koko">{t('reports_koko_bnpl')}</option>
            <option value="mintpay">{t('reports_mintpay_bnpl')}</option>
          </select>
        </div>

        {/* Live Search */}
        <div>
          <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
            <Search className="w-3 h-3 text-emerald-600" /> {t('search_filter') || 'Search Filter'}
          </label>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder={t('search_reports_placeholder') || 'Search Ref, SKU, Customer...'}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </div>
        </div>
      </div>

      {timeframe === 'custom' && (
        <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-bold">{t('reports_start_date')}</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-bold">{t('reports_end_date')}</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
};
