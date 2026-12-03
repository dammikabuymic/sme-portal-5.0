import React, { useState } from 'react';
import { StoreDatabase } from '../../types';
import { AdminViewMode } from '../../types/configSubtypes';
import { ExecutiveHeader } from './overview/ExecutiveHeader';
import { KpiCardsSection } from './overview/KpiCardsSection';
import { OperationShortcuts } from './overview/OperationShortcuts';
import { AnalyticsCharts } from './overview/AnalyticsCharts';
import { LicenseTelemetry } from './overview/LicenseTelemetry';
import { MarketingPlanCard } from './overview/MarketingPlanCard';
import { generateAuditLogId } from '../../utils/idGenerator';
import { getT } from './adminHelpers';
import { getPortalAuthHeaders } from '../../utils/superAdminAuthHeaders';

export interface OverviewTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  setActiveTab: (tab: any) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  triggerCentralUpgrade: () => void;
  revertToDemoLimits: () => void;
  setUserManagementSubTab?: (subTab: 'staff' | 'customers') => void;
  setConfigSubTab?: (subTab: 'banks' | 'couriers' | 'pickups' | 'districts' | 'general' | 'variants' | 'limits' | 'data_integrity' | 'audit_matrix') => void;
  effectiveViewMode?: AdminViewMode;
}

export default function OverviewTab({
  db,
  onSaveDb,
  activeLanguage,
  setActiveTab,
  triggerStatus,
  revertToDemoLimits,
  setUserManagementSubTab,
  setConfigSubTab,
  effectiveViewMode = 'complete'
}: OverviewTabProps) {
  // State for Revenue KPI timeframe toggle: '7d' vs '30d'
  const [revenueTimeframe, setRevenueTimeframe] = useState<'7d' | '30d'>('7d');
  const [isCapacityExpanded, setIsCapacityExpanded] = useState<boolean>(effectiveViewMode !== 'basic');

  const getBusinessName = () => {
    const titleVal = db?.config?.title;
    if (!titleVal) return "Store";
    if (typeof titleVal === "string") return titleVal;
    return titleVal[activeLanguage] || titleVal["en"] || "Store";
  };

  const bizName = getBusinessName();

  // --- KPI BOX 1: REVENUE SECTION (7 DAYS vs 30 DAYS & VERIFIED BANK/COD AMOUNT) ---
  const nowMs = Date.now();
  const timeframeDays = revenueTimeframe === '7d' ? 7 : 30;
  const cutoffMs = nowMs - (timeframeDays * 24 * 60 * 60 * 1000);

  const timeframeOrders = db.orders.filter(o => {
    const orderTime = new Date(o.createdAt).getTime();
    return !isNaN(orderTime) && orderTime >= cutoffMs && o.status !== 'cancelled' && o.fulfillment_status !== 'cancelled';
  });

  // If no orders in recent 7/30 days window, fall back to total non-cancelled orders for display if available
  const activeOrdersList = db.orders.filter(o => o.status !== 'cancelled' && o.fulfillment_status !== 'cancelled');
  const effectiveRevenueOrders = timeframeOrders.length > 0 ? timeframeOrders : activeOrdersList;

  const timeframeRevenue = effectiveRevenueOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const verifiedTimeframeRevenue = effectiveRevenueOrders
    .filter(o => o.payment_status === 'verified' || o.fulfillment_status === 'cod_verified' || o.fulfillment_status === 'payment_verified' || o.status === 'delivered')
    .reduce((sum, o) => sum + (o.total || 0), 0);

  // --- KPI BOX 2: FULFILLMENT ACTIVITY (NEW ORDER TO DELIVERY PIPELINE) ---
  const activePipelineOrders = db.orders.filter(o => 
    o.status !== 'cancelled' && o.status !== 'hold' && o.status !== 'suspended' &&
    o.fulfillment_status !== 'cancelled' && o.fulfillment_status !== 'hold'
  );

  const totalActiveItemsQuantity = activePipelineOrders.reduce((sum, o) => 
    sum + (o.items ? o.items.reduce((iSum, item) => iSum + (item.quantity || 1), 0) : 0), 0
  );

  const packingInDeliveryOrders = db.orders.filter(o => 
    ['accepted', 'processing', 'ready_for_pickup', 'in_transit', 'on_delivery'].includes(o.fulfillment_status || '')
  );

  const packingInDeliveryItemsQuantity = packingInDeliveryOrders.reduce((sum, o) => 
    sum + (o.items ? o.items.reduce((iSum, item) => iSum + (item.quantity || 1), 0) : 0), 0
  );

  // --- KPI BOX 3: REGISTERED CUSTOMERS (ALL USERS & ACTIVE BUYERS WITH MIN 1 ORDER) ---
  const allRegisteredCustomersCount = (db.customers || []).length;
  const activeCustomerEmails = new Set(
    db.orders
      .filter(o => o.status !== 'cancelled' && o.fulfillment_status !== 'cancelled')
      .map(o => o.customerEmail || o.customerPhone)
      .filter(Boolean)
  );
  const activeBuyersCount = (db.customers || []).filter(c => (c.email ? activeCustomerEmails.has(c.email) : false) || (c.phone ? activeCustomerEmails.has(c.phone) : false)).length || activeCustomerEmails.size;

  // --- KPI BOX 4: PRODUCTS & PRODUCT VARIANTS ---
  const activeProductsCount = db.products.filter(p => p.status !== 'inactive').length;
  const totalProductVariants = db.products.reduce((acc, p) => 
    acc + (p.variants && p.variants.length > 0 ? p.variants.length : 1), 0
  );
  const lowStockProducts = db.products.filter(p => p.stock < 20);

  // --- GRAPH 1: REAL DATABASE-DRIVEN REVENUE & ORDER CHRONOLOGY ---
  const getRevenueChronologyData = (daysCount: number) => {
    const datesMap: Record<string, { dateStr: string; dateDisplay: string; total: number; count: number }> = {};
    
    // Initialize past days
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const dateDisplay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      datesMap[dateKey] = { dateStr: dateKey, dateDisplay, total: 0, count: 0 };
    }

    db.orders.forEach(o => {
      if (o.status === 'cancelled' || o.fulfillment_status === 'cancelled') return;
      const d = new Date(o.createdAt);
      if (isNaN(d.getTime())) return;
      const dateKey = d.toISOString().split('T')[0];
      if (datesMap[dateKey]) {
        datesMap[dateKey].total += (o.total || 0);
        datesMap[dateKey].count += 1;
      }
    });

    const result = Object.values(datesMap);
    const hasData = result.some(r => r.total > 0);
    
    // Fallback to chronological db orders if recent date window is empty
    if (!hasData && db.orders.length > 0) {
      const orderDatesMap: Record<string, { dateDisplay: string; total: number; count: number }> = {};
      [...db.orders]
        .filter(o => o.status !== 'cancelled' && o.fulfillment_status !== 'cancelled')
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        .forEach(o => {
          const d = new Date(o.createdAt);
          if (isNaN(d.getTime())) return;
          const dateKey = d.toISOString().split('T')[0];
          const dateDisplay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (!orderDatesMap[dateKey]) {
            orderDatesMap[dateKey] = { dateDisplay, total: 0, count: 0 };
          }
          orderDatesMap[dateKey].total += (o.total || 0);
          orderDatesMap[dateKey].count += 1;
        });
      return Object.values(orderDatesMap);
    }

    return result;
  };

  const salesTrendData = getRevenueChronologyData(timeframeDays);

  // --- GRAPH 2: TOP DEMANDING & REVENUE GENERATING PRODUCTS (LAST 30 DAYS / OVERALL) ---
  const getTopDemandingProductsData = () => {
    const productMap: Record<string, { id: string; name: string; salesQty: number; revenue: number }> = {};
    
    db.products.forEach(p => {
      const pName = typeof p.name === 'string' ? p.name : (p.name[activeLanguage] || p.name.en || 'Product');
      productMap[p.id] = { id: p.id, name: pName, salesQty: 0, revenue: 0 };
    });

    db.orders.forEach(o => {
      if (o.status === 'cancelled' || o.fulfillment_status === 'cancelled') return;
      if (o.items && Array.isArray(o.items)) {
        o.items.forEach(item => {
          if (productMap[item.productId]) {
            productMap[item.productId].salesQty += item.quantity || 1;
            productMap[item.productId].revenue += (item.price || 0) * (item.quantity || 1);
          } else {
            productMap[item.productId] = {
              id: item.productId,
              name: typeof item.name === 'string' ? item.name : (item.name?.en || 'Product'),
              salesQty: item.quantity || 1,
              revenue: (item.price || 0) * (item.quantity || 1)
            };
          }
        });
      }
    });

    const sorted = Object.values(productMap)
      .sort((a, b) => b.revenue - a.revenue || b.salesQty - a.salesQty)
      .slice(0, 6); // Top 6 individual products

    return sorted;
  };

  const topProductsData = getTopDemandingProductsData();

  // Send upgrade request to Super Admin
  const handleSendSuperAdminUpgradeRequest = async () => {
    const t = getT(activeLanguage);
    try {
      const res = await fetch('/api/v1/upgrades/request', {
        method: 'POST',
        headers: getPortalAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          requestType: 'plan_upgrade',
          targetPlan: 'pro',
          storeName: bizName,
          note: `Tier capacity expansion requested from Admin Overview for ${bizName}.`
        })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        triggerStatus(json?.error || `Failed to submit upgrade request (HTTP ${res.status}).`, 'error');
        return;
      }

      const updatedDb = { ...db };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: t('store_admin_user') || 'Store Admin',
        action: 'Super Admin Upgrade Requested',
        details: `Submitted tier capacity expansion request (${json.request?.id || 'pending'}) for ${bizName} to Platform Console.`,
        timestamp: new Date().toISOString()
      });
      if (!updatedDb.config) updatedDb.config = {} as any;
      updatedDb.config.upgradeRequested = true;
      onSaveDb(updatedDb);
      triggerStatus(t('upgrade_req_sent_toast') || 'Upgrade Request submitted for Super Admin review!', 'success');
    } catch (err: any) {
      triggerStatus(err?.message || 'Failed to submit upgrade request.', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans text-left">
      <ExecutiveHeader
        bizName={bizName}
        activeLanguage={activeLanguage}
        db={db}
        activeProductsCount={activeProductsCount}
      />

      <KpiCardsSection
        revenueTimeframe={revenueTimeframe}
        setRevenueTimeframe={setRevenueTimeframe}
        timeframeRevenue={timeframeRevenue}
        verifiedTimeframeRevenue={verifiedTimeframeRevenue}
        activePipelineOrders={activePipelineOrders}
        totalActiveItemsQuantity={totalActiveItemsQuantity}
        packingInDeliveryOrders={packingInDeliveryOrders}
        packingInDeliveryItemsQuantity={packingInDeliveryItemsQuantity}
        allRegisteredCustomersCount={allRegisteredCustomersCount}
        activeBuyersCount={activeBuyersCount}
        activeProductsCount={activeProductsCount}
        totalProductVariants={totalProductVariants}
        lowStockProducts={lowStockProducts}
        activeLanguage={activeLanguage}
        setActiveTab={setActiveTab}
        setUserManagementSubTab={setUserManagementSubTab}
      />

      <OperationShortcuts
        db={db}
        setActiveTab={setActiveTab}
        setConfigSubTab={setConfigSubTab}
        activeLanguage={activeLanguage}
        effectiveViewMode={effectiveViewMode}
      />

      {effectiveViewMode !== 'basic' && (
        <AnalyticsCharts
          salesTrendData={salesTrendData}
          topProductsData={topProductsData}
          revenueTimeframe={revenueTimeframe}
          activeLanguage={activeLanguage}
          setActiveTab={setActiveTab}
        />
      )}

      <LicenseTelemetry
        db={db}
        isCapacityExpanded={isCapacityExpanded}
        setIsCapacityExpanded={setIsCapacityExpanded}
        handleSendSuperAdminUpgradeRequest={handleSendSuperAdminUpgradeRequest}
        revertToDemoLimits={revertToDemoLimits}
        activeLanguage={activeLanguage}
        setActiveTab={setActiveTab}
        setConfigSubTab={setConfigSubTab}
        effectiveViewMode={effectiveViewMode}
      />

      {effectiveViewMode === 'complete' && (
        <MarketingPlanCard
          db={db}
          handleSendSuperAdminUpgradeRequest={handleSendSuperAdminUpgradeRequest}
          activeLanguage={activeLanguage}
        />
      )}
    </div>
  );
}
