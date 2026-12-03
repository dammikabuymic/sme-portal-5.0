import React from 'react';
import { Mail, Phone, MessageSquare, Edit2, Key, ShieldAlert, Eye, ChevronLeft, ChevronRight, MapPin, Lock } from 'lucide-react';
import { Customer, Order } from '../../../../types';
import { parseAndFormatPhone, parseAndFormatAddress } from '../customerFormatters';

interface CustomersListTableProps {
  sortedCustomers: Customer[];
  paginatedCustomers: Customer[];
  allOrders: Order[];
  customerPage: number;
  setCustomerPage: React.Dispatch<React.SetStateAction<number>>;
  pageSize: number;
  totalPages: number;
  onOpenWhatsApp: (cust: Customer) => void;
  onEditCustomer: (cust: Customer) => void;
  onChangePassword: (cust: Customer) => void;
  onToggleBlacklist: (cust: Customer) => void;
  onSelectDetail: (cust: Customer) => void;
  onClearFilters: () => void;
  t?: (key: string) => string;
}

export function CustomersListTable({
  sortedCustomers,
  paginatedCustomers,
  allOrders,
  customerPage,
  setCustomerPage,
  pageSize,
  totalPages,
  onOpenWhatsApp,
  onEditCustomer,
  onChangePassword,
  onToggleBlacklist,
  onSelectDetail,
  onClearFilters,
  t = (k: string) => k
}: CustomersListTableProps) {
  if (sortedCustomers.length === 0) {
    return (
      <div className="p-16 text-center text-slate-500 space-y-3 bg-slate-50/50">
        <h4 className="text-sm font-bold text-slate-700">{t('cust_no_customers_found')}</h4>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">{t('cust_no_customers_desc')}</p>
        <button
          onClick={onClearFilters}
          className="mt-2 bg-slate-900 text-white px-4 py-2 text-xs font-bold rounded-xl hover:bg-slate-800 transition cursor-pointer border-0"
        >
          {t('cust_clear_filters')}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
      <div className="divide-y divide-slate-100">
        {paginatedCustomers.map(cust => {
          const customerOrders = allOrders.filter(o => o.customerPhone === cust.phone || o.customerEmail === cust.email);
          const completedOrders = customerOrders.filter(o => o.status !== 'cancelled');
          const totalSpend = completedOrders.reduce((sum, o) => sum + o.total, 0);
          const isVIP = totalSpend >= 15000 || completedOrders.length >= 3;
          const phoneInfo = parseAndFormatPhone(cust.phone);
          const addrInfo = parseAndFormatAddress(cust.address);

          return (
            <div 
              key={cust.id} 
              className={`transition-all duration-200 ${cust.isBlacklisted ? 'bg-rose-50/20' : 'hover:bg-slate-50/70'}`}
            >
              <div className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0 flex-1 w-full">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 shadow-2xs ${
                    cust.isBlacklisted ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                    isVIP ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-900 text-white'
                  }`}>
                    {cust.name ? cust.name.substring(0, 2).toUpperCase() : 'CU'}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-extrabold text-slate-900 text-sm break-words">{cust.name || t('cust_unnamed_client')}</h4>
                      {cust.isBlacklisted ? (
                        <span className="bg-rose-100 text-rose-700 text-[9px] font-black px-2 py-0.5 rounded-md uppercase border border-rose-200">
                          {t('cust_blocked_badge')}
                        </span>
                      ) : isVIP ? (
                        <span className="bg-indigo-100 text-indigo-800 text-[9px] font-black px-2 py-0.5 rounded-md uppercase border border-indigo-200">
                          {t('cust_vip_badge')}
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 text-[9px] font-bold px-2 py-0.5 rounded-md border border-slate-200">
                          {t('cust_active_badge')}
                        </span>
                      )}
                      {cust.mobileChangeStatus === 'pending' && (
                        <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-2 py-0.5 rounded-md border border-amber-300">
                          {t('cust_mobile_req_badge')} {cust.requestedPhone || t('cust_pending')}
                        </span>
                      )}
                      {cust.mobileChangeStatus === 'rejected' && (
                        <span className="bg-rose-50 text-rose-700 text-[9px] font-bold px-2 py-0.5 rounded-md border border-rose-200">
                          {t('cust_change_declined')}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono mt-1">
                      <span className="flex items-center gap-1 break-words min-w-0">
                        <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                        {cust.email || t('cust_no_email')}
                      </span>
                      {phoneInfo.mobile && (
                        <span className="flex items-center gap-1 text-slate-700 font-bold">
                          <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                          {phoneInfo.mobile}
                          {cust.mobileLocked !== false && cust.mobileChangeStatus !== 'approved' && (
                            <span title={t('cust_mobile_locked_title')}>
                              <Lock className="w-2.5 h-2.5 text-slate-400 ml-0.5" />
                            </span>
                          )}
                        </span>
                      )}
                      {addrInfo.fullAddress && addrInfo.fullAddress !== 'No registered delivery address' && (
                        <span className="flex items-start gap-1 text-slate-500 font-sans text-[11px] min-w-0">
                          <MapPin className="w-3 h-3 text-indigo-500 shrink-0 mt-0.5" />
                          <span className="break-words">{addrInfo.fullAddress}</span>
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-sans">
                        {t('cust_orders_prefix')} {customerOrders.length} | {t('cust_ltv_prefix')} LKR {totalSpend.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0 w-full md:w-auto justify-start md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                  {cust.phone && (
                    <button
                      onClick={() => onOpenWhatsApp(cust)}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-lg transition flex items-center gap-1 border border-emerald-200 cursor-pointer shadow-3xs"
                      title={t('cust_wa_title')}
                    >
                      <MessageSquare className="w-3 h-3 text-emerald-600" />
                      <span>{t('cust_wa_btn')}</span>
                    </button>
                  )}

                  <button
                    onClick={() => onEditCustomer(cust)}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold rounded-lg transition flex items-center gap-1 border border-slate-200 cursor-pointer shadow-3xs"
                    title={t('cust_edit_title')}
                  >
                    <Edit2 className="w-3 h-3 text-slate-500" />
                    <span>{t('cust_edit_btn')}</span>
                  </button>

                  <button
                    onClick={() => onChangePassword(cust)}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold rounded-lg transition flex items-center gap-1 border border-indigo-200 cursor-pointer shadow-3xs"
                    title={t('cust_pwd_title')}
                  >
                    <Key className="w-3 h-3 text-indigo-600" />
                  </button>

                  <button
                    onClick={() => onToggleBlacklist(cust)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer border shadow-3xs ${
                      cust.isBlacklisted 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300' 
                        : 'bg-rose-50 text-rose-700 border-rose-300'
                    }`}
                  >
                    <ShieldAlert className="w-3 h-3" />
                  </button>

                  <button
                    onClick={() => onSelectDetail(cust)}
                    className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-2xs border-0"
                  >
                    <Eye className="w-3 h-3 text-emerald-400" />
                    <span>{t('cust_view_profile_btn')}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-bold text-slate-600">
          <div>
            {t('cust_showing')} {((customerPage - 1) * pageSize) + 1} {t('cust_to')} {Math.min(customerPage * pageSize, sortedCustomers.length)} {t('cust_of')} {sortedCustomers.length} {t('cust_clients_unit')}
          </div>
          <div className="flex flex-wrap justify-center items-center gap-2">
            <button
              onClick={() => setCustomerPage(p => Math.max(1, p - 1))}
              disabled={customerPage === 1}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 transition cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> {t('cust_prev')}
            </button>
            <span className="px-2 font-mono">{t('cust_page')} {customerPage} {t('cust_of')} {totalPages}</span>
            <button
              onClick={() => setCustomerPage(p => Math.min(totalPages, p + 1))}
              disabled={customerPage === totalPages}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg disabled:opacity-40 transition cursor-pointer flex items-center gap-1"
            >
              {t('cust_next')} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
