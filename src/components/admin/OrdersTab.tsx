import React, { useState, useEffect } from 'react';
import { StoreDatabase, Customer } from '../../types';
import { adminTranslations as importedTranslations } from './adminTranslations';
import { useAutoCancelOrders } from '../../hooks/useAutoCancelOrders';
import { useOrderFiltering, OrderTab } from '../../hooks/useOrderFiltering';
import { useOrdersTabActions } from './orders/useOrdersTabActions';
import { OrdersHeaderControls } from './orders/OrdersHeaderControls';
import { OrdersTableList } from './orders/OrdersTableList';

interface OrdersTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  riskBlacklist: { phones: string[]; emails: string[] };
  setRiskBlacklist: React.Dispatch<React.SetStateAction<{ phones: string[]; emails: string[] }>>;
  selectedCustomerRef: Customer | null;
  setSelectedCustomerRef: React.Dispatch<React.SetStateAction<Customer | null>>;
  externalSearchQuery?: string;
}

export default function OrdersTab({
  db,
  onSaveDb,
  activeLanguage,
  triggerStatus,
  riskBlacklist,
  setRiskBlacklist,
  selectedCustomerRef,
  setSelectedCustomerRef,
  externalSearchQuery,
}: OrdersTabProps) {
  const [selectedOrderTab, setSelectedOrderTab] = useState<OrderTab>('new_orders');
  const [orderQuery, setOrderQuery] = useState(externalSearchQuery || '');
  const [showOrderSettings, setShowOrderSettings] = useState(false);
  const lastExtSearch = React.useRef(externalSearchQuery || '');

  useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== lastExtSearch.current) {
      lastExtSearch.current = externalSearchQuery;
      setOrderQuery(externalSearchQuery);
      if (externalSearchQuery.trim()) setSelectedOrderTab('all');
    }
  }, [externalSearchQuery]);

  useEffect(() => {
    if (selectedCustomerRef) {
      setOrderQuery(selectedCustomerRef.email || selectedCustomerRef.phone || '');
      setSelectedOrderTab('all');
    }
  }, [selectedCustomerRef]);

  useAutoCancelOrders(db, onSaveDb, triggerStatus);

  const {
    setOrderPage,
    queueCounts,
    totalItems,
    totalPages,
    currentPage,
    startIndex,
    visibleOrders,
    orderPageSize,
  } = useOrderFiltering(db, orderQuery, selectedOrderTab, 10);

  const {
    selectedOrders,
    setSelectedOrders,
    isBatchDispatching,
    setIsBatchDispatching,
    expandedOrders,
    setExpandedOrders,
    editingOrderDetails,
    setEditingOrderDetails,
    handleStatusTransition,
    handleBatchStatusUpdate,
    handleExportCSV,
    analyzeCustomerRef
  } = useOrdersTabActions(db, onSaveDb, triggerStatus, riskBlacklist, setSelectedCustomerRef);

  const t = (key: string): string => {
    if (importedTranslations[key]) {
      return importedTranslations[key][activeLanguage] || importedTranslations[key]['en'] || key;
    }
    return key;
  };

  return (
    <div className="space-y-6">
      <OrdersHeaderControls
        db={db}
        onSaveDb={onSaveDb}
        triggerStatus={triggerStatus}
        orderQuery={orderQuery}
        setOrderQuery={setOrderQuery}
        setOrderPage={setOrderPage}
        showOrderSettings={showOrderSettings}
        setShowOrderSettings={setShowOrderSettings}
        selectedOrderTab={selectedOrderTab}
        setSelectedOrderTab={setSelectedOrderTab}
        queueCounts={queueCounts}
        t={t}
      />

      <OrdersTableList
        db={db}
        onSaveDb={onSaveDb}
        activeLanguage={activeLanguage}
        triggerStatus={triggerStatus}
        riskBlacklist={riskBlacklist}
        setRiskBlacklist={setRiskBlacklist}
        selectedCustomerRef={selectedCustomerRef}
        setSelectedCustomerRef={setSelectedCustomerRef}
        visibleOrders={visibleOrders}
        startIndex={startIndex}
        orderPageSize={orderPageSize}
        totalItems={totalItems}
        currentPage={currentPage}
        totalPages={totalPages}
        setOrderPage={setOrderPage}
        selectedOrders={selectedOrders}
        setSelectedOrders={setSelectedOrders}
        expandedOrders={expandedOrders}
        setExpandedOrders={setExpandedOrders}
        editingOrderDetails={editingOrderDetails}
        setEditingOrderDetails={setEditingOrderDetails}
        isBatchDispatching={isBatchDispatching}
        setIsBatchDispatching={setIsBatchDispatching}
        handleStatusTransition={handleStatusTransition}
        handleBatchStatusUpdate={handleBatchStatusUpdate}
        handleExportCSV={handleExportCSV}
        analyzeCustomerRef={analyzeCustomerRef}
        t={t}
      />
    </div>
  );
}
