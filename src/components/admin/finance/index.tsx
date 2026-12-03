import React from 'react';
import { FinanceTabProps } from './types';
import { useFinanceState } from './useFinanceState';
import { FinanceHeader } from './components/FinanceHeader';
import { FinanceOrdersTable } from './components/FinanceOrdersTable';
import { FinanceCustomersTable } from './components/FinanceCustomersTable';
import { FinanceProductsTable } from './components/FinanceProductsTable';
import { FinanceCourierTable } from './components/FinanceCourierTable';
import { getT } from '../adminHelpers';

export default function FinanceTab(props: FinanceTabProps) {
  const t = props.t || getT(props.activeLanguage || 'en');
  const state = useFinanceState({ ...props, t });

  return (
    <div className="space-y-6 pb-12">
      <FinanceHeader
        financeSubTab={state.financeSubTab}
        onSubTabChange={state.handleSubTabChange}
        totalGrossRevenue={state.totalGrossRevenue}
        avgAov={state.avgAov}
        totalOrdersCount={state.filteredOrders.length}
        onExportCsv={state.exportCsv}
        t={t}
      />

      {state.financeSubTab === 'orders' && (
        <FinanceOrdersTable
          orders={state.filteredOrders}
          financeSearchQuery={state.financeSearchQuery}
          setFinanceSearchQuery={state.setFinanceSearchQuery}
          paymentMethodFilter={state.paymentMethodFilter}
          setPaymentMethodFilter={state.setPaymentMethodFilter}
          currentPage={state.currentPage}
          setCurrentPage={state.setCurrentPage}
          pageSize={state.pageSize}
          onSelectOrder={state.setFinanceSelectedOrder}
          t={t}
        />
      )}

      {state.financeSubTab === 'customers' && (
        <FinanceCustomersTable db={props.db} t={t} />
      )}

      {state.financeSubTab === 'products' && (
        <FinanceProductsTable db={props.db} renderLocal={props.renderLocal} t={t} />
      )}

      {state.financeSubTab === 'courier' && (
        <FinanceCourierTable t={t} />
      )}
    </div>
  );
}
