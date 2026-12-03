import React from 'react';
import { Users, Award, UserPlus, ShieldAlert, Plus, Download, Search, LayoutGrid, LayoutList } from 'lucide-react';
import { CustomerSubTab, CustomerViewMode, CustomerSortBy, RegTimeframe } from '../types';

interface CustomersHeaderProps {
  totalCustomers: number;
  customersWithOrdersCount: number;
  vipCustomersCount: number;
  newRegistrationsCount: number;
  blacklistedCount: number;
  regTimeframe: RegTimeframe;
  setRegTimeframe: (tf: RegTimeframe) => void;
  subTab: CustomerSubTab;
  setSubTab: (st: CustomerSubTab) => void;
  viewMode: CustomerViewMode;
  setViewMode: (vm: CustomerViewMode) => void;
  searchQuery: string;
  setSearchQuery: (sq: string) => void;
  districtFilter: string;
  setDistrictFilter: (df: string) => void;
  tierFilter: 'all' | 'vip' | 'repeat' | 'prospect' | 'blacklisted';
  setTierFilter: (tf: 'all' | 'vip' | 'repeat' | 'prospect' | 'blacklisted') => void;
  sortBy: CustomerSortBy;
  setSortBy: (sb: CustomerSortBy) => void;
  sriLankanDistricts: string[];
  handleExportCSV: () => void;
  onAddNewCustomer: () => void;
  t: (key: string) => string;
}

export function CustomersHeader({
  totalCustomers,
  customersWithOrdersCount,
  vipCustomersCount,
  newRegistrationsCount,
  blacklistedCount,
  regTimeframe,
  setRegTimeframe,
  subTab,
  setSubTab,
  viewMode,
  setViewMode,
  searchQuery,
  setSearchQuery,
  districtFilter,
  setDistrictFilter,
  tierFilter,
  setTierFilter,
  sortBy,
  setSortBy,
  sriLankanDistricts,
  handleExportCSV,
  onAddNewCustomer,
  t
}: CustomersHeaderProps) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* KPI Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('total_registered_clients') || 'Total Registered Clients'}</p>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{totalCustomers}</h3>
            <span className="text-[10px] sm:text-[11px] text-emerald-600 font-semibold mt-0.5 block">{customersWithOrdersCount} {t('cust_active_buyers_suffix')}</span>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0">
            <Users className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('vip_high_value_buyers') || 'VIP High-Value Buyers'}</p>
            <h3 className="text-xl sm:text-2xl font-black text-indigo-900 mt-1">{vipCustomersCount}</h3>
            <span className="text-[10px] sm:text-[11px] text-indigo-600 font-semibold mt-0.5 block">{t('cust_vip_threshold_hint')}</span>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold shrink-0">
            <Award className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                {t('new_customer_registrations') || 'New Customer Registrations'}
              </p>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{newRegistrationsCount}</h3>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold shrink-0">
              <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          
          <div className="flex items-center gap-1 mt-3 bg-slate-100 p-1 rounded-xl">
            {(['24h', '7d', '30d', '90d', 'all'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setRegTimeframe(tf)}
                className={`flex-1 text-[10px] font-bold py-0.5 rounded-lg transition cursor-pointer ${
                  regTimeframe === tf 
                    ? 'bg-white text-emerald-800 shadow-2xs' 
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tf === '24h' ? '24h' : tf === '7d' ? '7d' : tf === '30d' ? '30d' : tf === '90d' ? '90d' : t('cust_tf_all')}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">{t('blocked_risk_accounts') || 'Blocked Risk Accounts'}</p>
            <h3 className="text-xl sm:text-2xl font-black text-rose-600 mt-1">{blacklistedCount}</h3>
            <span className="text-[10px] sm:text-[11px] text-rose-500 font-semibold mt-0.5 block">{t('cust_cod_fraud_protection')}</span>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold shrink-0">
            <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>
      </div>

      {/* Navigation & Action Bar */}
      <div className="p-3.5 sm:p-5 flex flex-col md:flex-row justify-between items-center md:items-center text-center md:text-left gap-3 sm:gap-4 bg-slate-50/50 rounded-xl sm:rounded-2xl border border-slate-200/85">
        <div className="w-full md:w-auto">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center justify-center md:justify-start gap-2">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 shrink-0" />
              <span>{t('cust_directory_crm') || 'Customer Directory & Client CRM'}</span>
            </h2>
            <div className="flex flex-wrap justify-center bg-slate-200/70 p-0.5 rounded-lg text-[11px] sm:text-xs font-bold text-slate-600">
              <button
                type="button"
                onClick={() => setSubTab('customers')}
                className={`px-2.5 sm:px-3 py-1 rounded-md transition cursor-pointer border-0 ${subTab === 'customers' ? 'bg-white text-emerald-950 shadow-3xs' : 'hover:text-slate-900 bg-transparent'}`}
              >
                {t('cust_directory_subtab') || 'Client Directory'} ({totalCustomers})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('blacklist')}
                className={`px-2.5 sm:px-3 py-1 rounded-md transition cursor-pointer border-0 ${subTab === 'blacklist' ? 'bg-white text-rose-950 shadow-3xs' : 'hover:text-slate-900 bg-transparent'}`}
              >
                {t('cust_fraud_blacklist_subtab') || 'Fraud Blacklist Rules'} ({blacklistedCount})
              </button>
            </div>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 mt-1.5 sm:mt-1">{t('cust_manage_desc') || 'Manage client relationship profiles, lifetime values, order histories, and COD fraud risk scores.'}</p>
        </div>
        
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-3 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-3xs"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" /> {t('export_csv') || 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={onAddNewCustomer}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer border-0 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> {t('add_new_customer') || 'Add New Customer'}
          </button>
        </div>
      </div>

      {subTab === 'customers' && (
        <div className="p-3 sm:p-4 bg-slate-50/80 border border-slate-200 rounded-xl sm:rounded-2xl space-y-2.5 sm:space-y-3">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder={t('cust_search_ph')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-[11px] sm:text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 font-medium"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-center sm:justify-end">
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="w-full sm:w-auto bg-white border border-slate-200 text-slate-700 px-3 py-2 text-[11px] sm:text-xs font-bold rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="all">{t('cust_all_districts')}</option>
                {sriLankanDistricts.map(d => (
                  <option key={d} value={d}>{d} {t('cust_district_suffix')}</option>
                ))}
              </select>

              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value as any)}
                className="w-full sm:w-auto bg-white border border-slate-200 text-slate-700 px-3 py-2 text-[11px] sm:text-xs font-bold rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="all">{t('cust_all_client_tiers')}</option>
                <option value="vip">{t('cust_tier_vip')}</option>
                <option value="repeat">{t('cust_tier_repeat')}</option>
                <option value="prospect">{t('cust_tier_prospect')}</option>
                <option value="blacklisted">{t('cust_tier_blacklisted')}</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full sm:w-auto bg-white border border-slate-200 text-slate-700 px-3 py-2 text-[11px] sm:text-xs font-bold rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
              >
                <option value="ltv_desc">{t('cust_sort_ltv_desc')}</option>
                <option value="orders_desc">{t('cust_sort_orders_desc')}</option>
                <option value="risk_desc">{t('cust_sort_risk_desc')}</option>
                <option value="newest">{t('cust_sort_newest')}</option>
                <option value="name_asc">{t('cust_sort_name_asc')}</option>
              </select>

              <div className="flex bg-white border border-slate-200 rounded-xl p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`p-1 rounded-lg transition cursor-pointer border-0 ${viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-700'}`}
                  title={t('cust_table_view')}
                >
                  <LayoutList className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`p-1 rounded-lg transition cursor-pointer border-0 ${viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-700'}`}
                  title={t('cust_card_view')}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
