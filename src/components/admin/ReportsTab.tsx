import React, { useState } from 'react';
import { StoreDatabase, LocalizedString } from '../../types';
import { 
  ReportMainCategory, 
  ReportSubCategory, 
  exportReportCSV, 
  exportReportExcel 
} from './reports/reportsUtils';
import { ReportsHeaderNav } from './reports/ReportsHeaderNav';
import { ReportsFiltersBar } from './reports/ReportsFiltersBar';
import { ReportsMetricsSummary } from './reports/ReportsMetricsSummary';
import { ReportsAnalyticsChart } from './reports/ReportsAnalyticsChart';
import { ReportsTablesList } from './reports/ReportsTablesList';
import { getT } from './adminHelpers';
import { isAuditCsvEnabled } from '../../utils/adminViewMode';

interface ReportsTabProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
  activeLanguage: string;
  renderLocal?: (str: string | LocalizedString | undefined) => string;
  t?: (key: string) => string;
  initialMainCategory?: ReportMainCategory;
  initialSubCategory?: ReportSubCategory;
}

export type { ReportMainCategory, ReportSubCategory };

export default function ReportsTab({
  db,
  triggerStatus,
  activeLanguage,
  initialMainCategory,
  initialSubCategory,
  t
}: ReportsTabProps) {
  const tr = t || getT(activeLanguage as 'en' | 'si' | 'ta');
  const canExport = isAuditCsvEnabled(db.config);
  const [mainCategory, setMainCategory] = useState<ReportMainCategory>(initialMainCategory || 'operational');
  const [subCategory, setSubCategory] = useState<ReportSubCategory>(initialSubCategory || 'ops_courier_manifest');

  // Filters State
  const [timeframe, setTimeframe] = useState<'today' | '7days' | '30days' | 'this_month' | 'ytd' | 'custom' | 'all'>('30days');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // Helper for localized string rendering
  const renderLocal = (str: string | LocalizedString | undefined): string => {
    if (!str) return '';
    if (typeof str === 'string') {
      if (activeLanguage === 'en') {
        return str.replace(/[\u0D80-\u0DFF\u0B80-\u0BFF]+/g, '').replace(/\(\s*\)/g, '').trim() || str;
      }
      return str;
    }
    const res = str[activeLanguage as keyof LocalizedString] || str.en || '';
    if (activeLanguage === 'en' && typeof res === 'string') {
      return res.replace(/[\u0D80-\u0DFF\u0B80-\u0BFF]+/g, '').replace(/\(\s*\)/g, '').trim() || res;
    }
    return res;
  };

  // Base Data Lists
  const orders = db.orders || [];
  const products = db.products || [];

  // Filtered Orders logic
  const filteredOrders = orders.filter(o => {
    const query = searchQuery.toLowerCase().trim();
    if (query) {
      const matchId = o.id.toLowerCase().includes(query);
      const matchName = o.customerName.toLowerCase().includes(query);
      const matchPhone = o.customerPhone ? o.customerPhone.toLowerCase().includes(query) : false;
      if (!matchId && !matchName && !matchPhone) return false;
    }

    if (districtFilter !== 'all') {
      const oDist = o.district || 'Colombo';
      if (oDist.toLowerCase() !== districtFilter.toLowerCase()) return false;
    }

    if (paymentFilter !== 'all') {
      const method = (o.paymentMethod || (o as any).payment_method || 'cod').toLowerCase();
      if (method !== paymentFilter.toLowerCase()) return false;
    }

    if (o.createdAt) {
      const date = new Date(o.createdAt).getTime();
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;

      if (timeframe === 'today') {
        const startOfDay = new Date().setHours(0,0,0,0);
        if (date < startOfDay) return false;
      } else if (timeframe === '7days') {
        if (now - date > 7 * dayMs) return false;
      } else if (timeframe === '30days') {
        if (now - date > 30 * dayMs) return false;
      } else if (timeframe === 'this_month') {
        const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
        if (date < startOfMonth) return false;
      } else if (timeframe === 'ytd') {
        const startOfYear = new Date(new Date().getFullYear(), 0, 1).getTime();
        if (date < startOfYear) return false;
      } else if (timeframe === 'custom') {
        if (customStartDate && date < new Date(customStartDate).getTime()) return false;
        if (customEndDate && date > new Date(customEndDate).setHours(23, 59, 59, 999)) return false;
      }
    }

    return true;
  });

  // Filtered Products
  const filteredProducts = products.filter(p => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    const name = renderLocal(p.name).toLowerCase();
    const sku = (p.sku || '').toLowerCase();
    return name.includes(query) || sku.includes(query);
  });

  // Top KPI Metrics calculated strictly from database
  const totalGrossRevenue = filteredOrders.reduce((sum, o) => sum + o.total, 0);
  const totalOrdersCount = filteredOrders.length;
  const fulfilledOrdersCount = filteredOrders.filter(o => o.fulfillment_status === 'delivered' || o.fulfillment_status === 'shipped').length;
  const fulfillmentRate = totalOrdersCount > 0 ? Math.round((fulfilledOrdersCount / totalOrdersCount) * 100) : 100;
  const avgOrderValue = totalOrdersCount > 0 ? Math.round(totalGrossRevenue / totalOrdersCount) : 0;

  // Handlers
  const handleMainCategorySwitch = (cat: ReportMainCategory) => {
    setMainCategory(cat);
    setCurrentPage(1);
    if (cat === 'operational') setSubCategory('ops_courier_manifest');
    if (cat === 'management') setSubCategory('mgmt_sales_category');
    if (cat === 'financial') setSubCategory('fin_commerce_ledgers');
  };

  const handleSubCategorySwitch = (sub: ReportSubCategory) => {
    setSubCategory(sub);
    setCurrentPage(1);
  };

  const handlePrintReport = () => window.print();

  return (
    <div className="space-y-6 animate-fade-in text-left">
      <ReportsHeaderNav
        activeLanguage={activeLanguage}
        mainCategory={mainCategory}
        subCategory={subCategory}
        handleMainCategorySwitch={handleMainCategorySwitch}
        handleSubCategorySwitch={handleSubCategorySwitch}
        handlePrintReport={handlePrintReport}
        handleExportExcel={() => {
          if (!canExport) {
            triggerStatus('Report export is disabled under your subscription feature settings.', 'error');
            return;
          }
          exportReportExcel(subCategory, triggerStatus, tr);
        }}
        handleExportCSV={() => {
          if (!canExport) {
            triggerStatus('Report CSV export is disabled under your subscription feature settings.', 'error');
            return;
          }
          exportReportCSV(subCategory, filteredProducts, filteredOrders, db, renderLocal, totalGrossRevenue, triggerStatus, tr);
        }}
        canExport={canExport}
        t={tr}
      />

      <ReportsFiltersBar
        timeframe={timeframe}
        setTimeframe={setTimeframe}
        customStartDate={customStartDate}
        setCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        setCustomEndDate={setCustomEndDate}
        districtFilter={districtFilter}
        setDistrictFilter={setDistrictFilter}
        paymentFilter={paymentFilter}
        setPaymentFilter={setPaymentFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        setCurrentPage={setCurrentPage}
        t={tr}
        activeLanguage={activeLanguage}
      />

      <ReportsMetricsSummary
        totalGrossRevenue={totalGrossRevenue}
        totalOrdersCount={totalOrdersCount}
        fulfillmentRate={fulfillmentRate}
        avgOrderValue={avgOrderValue}
        filteredOrders={filteredOrders}
        t={tr}
      />

      <ReportsAnalyticsChart
        mainCategory={mainCategory}
        subCategory={subCategory}
        filteredOrders={filteredOrders}
        filteredProducts={filteredProducts}
        db={db}
        activeLanguage={activeLanguage}
        renderLocal={renderLocal}
        t={tr}
      />

      <ReportsTablesList
        db={db}
        subCategory={subCategory}
        activeLanguage={activeLanguage}
        renderLocal={renderLocal}
        filteredOrders={filteredOrders}
        filteredProducts={filteredProducts}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        pageSize={pageSize}
        totalGrossRevenue={totalGrossRevenue}
        t={tr}
      />
    </div>
  );
}
