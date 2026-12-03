import { useState } from 'react';
import { FinanceTabProps } from './types';
import { getT } from '../adminHelpers';

export function useFinanceState({ db, triggerStatus, t: propT, activeLanguage = 'en' }: FinanceTabProps) {
  const t = propT || getT(activeLanguage);
  const [financeSubTab, setFinanceSubTab] = useState<'orders' | 'customers' | 'products' | 'courier'>('orders');
  const [financeSearchQuery, setFinanceSearchQuery] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all');
  const [timeframeFilter, setTimeframeFilter] = useState<string>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [financeSelectedOrder, setFinanceSelectedOrder] = useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  const handleSubTabChange = (tab: 'orders' | 'customers' | 'products' | 'courier') => {
    setFinanceSubTab(tab);
    setCurrentPage(1);
  };

  const orders = db.orders || [];

  const filteredOrders = orders.filter(ord => {
    const query = financeSearchQuery.toLowerCase().trim();
    const method = (ord.paymentMethod || (ord as any).payment_method || 'cod').toLowerCase();
    const status = (ord.payment_status || 'pending').toLowerCase();

    const matchesSearch = !query ||
      ord.id.toLowerCase().includes(query) ||
      ord.customerName.toLowerCase().includes(query) ||
      (ord.customerEmail && ord.customerEmail.toLowerCase().includes(query));

    const matchesMethod = paymentMethodFilter === 'all' || method === paymentMethodFilter.toLowerCase();
    const matchesStatus = paymentStatusFilter === 'all' || status === paymentStatusFilter.toLowerCase();

    let matchesTimeframe = true;
    if (ord.createdAt) {
      const ordDate = new Date(ord.createdAt).getTime();
      const now = Date.now();
      const daysDiff = (now - ordDate) / (1000 * 60 * 60 * 24);

      if (timeframeFilter === '24h') matchesTimeframe = daysDiff <= 1;
      else if (timeframeFilter === '7d') matchesTimeframe = daysDiff <= 7;
      else if (timeframeFilter === '30d') matchesTimeframe = daysDiff <= 30;
      else if (timeframeFilter === '90d') matchesTimeframe = daysDiff <= 90;
      else if (timeframeFilter === '1y') matchesTimeframe = daysDiff <= 365;
      else if (timeframeFilter === 'custom') {
        if (customStartDate) {
          const startMs = new Date(customStartDate).getTime();
          if (ordDate < startMs) matchesTimeframe = false;
        }
        if (customEndDate) {
          const endMs = new Date(customEndDate).setHours(23, 59, 59, 999);
          if (ordDate > endMs) matchesTimeframe = false;
        }
      }
    }

    return matchesSearch && matchesMethod && matchesStatus && matchesTimeframe;
  });

  const totalGrossRevenue = filteredOrders.reduce((sum, o) => sum + o.total, 0);
  const avgAov = filteredOrders.length > 0 ? Math.round(totalGrossRevenue / filteredOrders.length) : 0;
  const totalShippingFeeCollected = filteredOrders.reduce((sum, o) => sum + ((o as any).shippingFee || (o as any).shippingCost || 350), 0);

  const exportCsv = () => {
    const headers = ['Order ID', 'Customer', 'Date', 'Payment Method', 'Payment Status', 'Total (LKR)'];
    const rows = filteredOrders.map(o => [
      o.id,
      `"${o.customerName}"`,
      o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '',
      o.paymentMethod || 'cod',
      o.payment_status || 'pending',
      o.total.toFixed(2)
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `financial_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerStatus(t('fin_export_csv_success'), 'success');
  };

  return {
    financeSubTab,
    financeSearchQuery, setFinanceSearchQuery,
    paymentMethodFilter, setPaymentMethodFilter,
    paymentStatusFilter, setPaymentStatusFilter,
    timeframeFilter, setTimeframeFilter,
    customStartDate, setCustomStartDate,
    customEndDate, setCustomEndDate,
    financeSelectedOrder, setFinanceSelectedOrder,
    currentPage, setCurrentPage,
    pageSize,
    handleSubTabChange,
    filteredOrders,
    totalGrossRevenue,
    avgAov,
    totalShippingFeeCollected,
    exportCsv
  };
}
