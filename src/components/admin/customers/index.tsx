import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, X } from 'lucide-react';
import { getT } from '../adminHelpers';
import { CustomersTabProps } from './types';
import { useCustomersState } from './useCustomersState';
import { CustomersHeader } from './components/CustomersHeader';
import { CustomersListTable } from './components/CustomersListTable';
import { CustomerDetailStudio } from './components/CustomerDetailStudio';
import { BlacklistManagerView } from './components/BlacklistManagerView';
import { CustomerModals } from './components/CustomerModals';

export function CustomersTab(props: CustomersTabProps) {
  const t = props.t || getT(props.activeLanguage || 'en');
  const state = useCustomersState({ ...props, t });
  const [copiedCustCred, setCopiedCustCred] = useState(false);
  const cfgTitle = props.db?.config?.title;
  const storeTitle = typeof cfgTitle === 'string'
    ? cfgTitle
    : (cfgTitle?.[props.activeLanguage] || cfgTitle?.en || t('cust_our_store'));

  if (state.selectedCustomerForDetail) {
    return (
      <CustomerDetailStudio
        cust={state.selectedCustomerForDetail}
        db={props.db}
        activeLanguage={props.activeLanguage}
        storeTitle={storeTitle}
        t={t}
        onBack={() => state.setSelectedCustomerForDetail(null)}
        onOpenWhatsApp={(cust) => {
          state.setWhatsappModalCustomer(cust);
          state.setWhatsappPreset('greeting');
          state.setWhatsappCustomMsg(`${t('cust_greeting_hello')} ${cust.name || t('customer_fallback')}, ${t('cust_greeting_from')} ${storeTitle}!`);
        }}
        onEditCustomer={(cust) => props.setEditingCustomer(cust)}
        onToggleBlacklist={state.toggleCustomerBlacklist}
        activeDetailTab={state.activeDetailTab}
        setActiveDetailTab={state.setActiveDetailTab}
        setActiveInvoiceOrder={state.setActiveInvoiceOrder}
        promoValueInput={state.promoValueInput}
        setPromoValueInput={state.setPromoValueInput}
        promoTypeInput={state.promoTypeInput}
        setPromoTypeInput={state.setPromoTypeInput}
        promoCodeInput={state.promoCodeInput}
        setPromoCodeInput={state.setPromoCodeInput}
        onGeneratePromo={state.handleGenerateAndSavePromo}
        newCrmNote={state.newCrmNote}
        setNewCrmNote={state.setNewCrmNote}
        onSaveCrmNote={() => {
          if (!state.newCrmNote.trim()) return;
          props.triggerStatus(t('cust_crm_note_saved'), 'success');
          state.setNewCrmNote('');
        }}
        getWhatsAppLink={state.getWhatsAppLink}
        onMobileChangeDecision={state.handleMobileChangeDecision}
      />
    );
  }

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <CustomersHeader
        totalCustomers={state.totalCustomers}
        customersWithOrdersCount={state.allCustomers.filter(c => 
          state.allOrders.some(o => o.customerPhone === c.phone || o.customerEmail === c.email)
        ).length}
        vipCustomersCount={state.vipCustomersCount}
        newRegistrationsCount={state.newRegistrationsCount}
        blacklistedCount={state.blacklistedCount}
        regTimeframe={state.regTimeframe}
        setRegTimeframe={state.setRegTimeframe}
        subTab={state.subTab}
        setSubTab={state.setSubTab}
        viewMode={state.viewMode}
        setViewMode={state.setViewMode}
        searchQuery={state.searchQuery}
        setSearchQuery={state.setSearchQuery}
        districtFilter={state.districtFilter}
        setDistrictFilter={state.setDistrictFilter}
        tierFilter={state.tierFilter}
        setTierFilter={state.setTierFilter}
        sortBy={state.sortBy}
        setSortBy={state.setSortBy}
        sriLankanDistricts={state.sriLankanDistricts}
        handleExportCSV={state.handleExportCSV}
        onAddNewCustomer={() => props.setEditingCustomer({ name: '', email: '', phone: '', address: '', wishlist: [] })}
        t={t}
      />

      {state.issuedCustomerCredential && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Temporary Customer Password for {state.issuedCustomerCredential.name} ({state.issuedCustomerCredential.email})
            </p>
            <p className="text-[11px] text-emerald-800">
              One-time display only. The customer will be required to set a new password upon next sign-in.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <code className="px-3 py-1.5 bg-white border border-emerald-300 rounded-lg font-mono text-xs font-bold text-slate-900">
              {state.issuedCustomerCredential.password}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(state.issuedCustomerCredential!.password);
                setCopiedCustCred(true);
                setTimeout(() => setCopiedCustCred(false), 2000);
              }}
              className="px-3 py-1.5 bg-white hover:bg-emerald-100 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-900 flex items-center gap-1 cursor-pointer"
            >
              {copiedCustCred ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCustCred ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => state.setIssuedCustomerCredential(null)}
              aria-label="Dismiss customer credential notice"
              className="p-1.5 text-emerald-700 hover:text-emerald-900 bg-transparent border-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {state.subTab === 'customers' ? (
        <CustomersListTable
          sortedCustomers={state.sortedCustomers}
          paginatedCustomers={state.paginatedCustomers}
          allOrders={state.allOrders}
          customerPage={state.customerPage}
          setCustomerPage={state.setCustomerPage}
          pageSize={state.pageSize}
          totalPages={state.totalPages}
          onOpenWhatsApp={(cust) => {
            state.setWhatsappModalCustomer(cust);
            state.setWhatsappPreset('greeting');
          }}
          onEditCustomer={(cust) => props.setEditingCustomer(cust)}
          onChangePassword={(cust) => {
            state.setPasswordModalCustomer(cust);
            state.setNewPasswordInput('');
          }}
          onToggleBlacklist={state.toggleCustomerBlacklist}
          onSelectDetail={(cust) => state.setSelectedCustomerForDetail(cust)}
          onClearFilters={() => {
            state.setSearchQuery('');
            state.setDistrictFilter('all');
            state.setTierFilter('all');
          }}
          t={t}
        />
      ) : (
        <BlacklistManagerView
          riskBlacklist={props.riskBlacklist}
          setRiskBlacklist={props.setRiskBlacklist}
          triggerStatus={props.triggerStatus}
          t={t}
        />
      )}

      <CustomerModals
        editingCustomer={props.editingCustomer}
        setEditingCustomer={props.setEditingCustomer}
        onSaveCustomer={state.handleSaveCustomer}
        passwordModalCustomer={state.passwordModalCustomer}
        setPasswordModalCustomer={state.setPasswordModalCustomer}
        newPasswordInput={state.newPasswordInput}
        setNewPasswordInput={state.setNewPasswordInput}
        onSavePassword={state.handlePasswordChange}
        whatsappModalCustomer={state.whatsappModalCustomer}
        setWhatsappModalCustomer={state.setWhatsappModalCustomer}
        whatsappPreset={state.whatsappPreset}
        setWhatsappPreset={state.setWhatsappPreset}
        activeInvoiceOrder={state.activeInvoiceOrder}
        setActiveInvoiceOrder={state.setActiveInvoiceOrder}
        getCleanPhone={state.getCleanPhone}
        getWhatsAppLink={state.getWhatsAppLink}
        storeTitle={storeTitle}
        t={t}
      />
    </div>
  );
}

export default CustomersTab;
