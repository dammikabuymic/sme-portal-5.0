import { useState, useMemo, useEffect } from 'react';
import { Customer, Order } from '../../../types';
import { CustomerSortBy, RegTimeframe } from './types';
import { parseAndFormatPhone } from './customerFormatters';

export const SRI_LANKAN_DISTRICTS = [
  'Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya',
  'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi', 'Mannar',
  'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee',
  'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
  'Moneragala', 'Ratnapura', 'Kegalle'
];

export const getCleanPhone = (phone?: string) => {
  if (!phone) return '';
  const parsed = parseAndFormatPhone(phone);
  const targetPhone = parsed.whatsapp || parsed.mobile || phone;
  let clean = targetPhone.replace(/[^0-9]/g, '');
  if (clean.startsWith('0')) {
    clean = '94' + clean.substring(1);
  } else if (!clean.startsWith('94')) {
    clean = '94' + clean;
  }
  return clean;
};

export const getWhatsAppLink = (phone?: string, text?: string) => {
  const clean = getCleanPhone(phone);
  if (!clean) return '#';
  const encodedText = text ? encodeURIComponent(text) : '';
  return `https://wa.me/${clean}${encodedText ? `?text=${encodedText}` : ''}`;
};

export function useCustomerMetricsAndFiltering(
  allCustomers: Customer[],
  allOrders: Order[],
  t: (key: string) => string,
  triggerStatus: (text: string, type: 'success' | 'error') => void
) {
  const [regTimeframe, setRegTimeframe] = useState<RegTimeframe>('30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState<'all' | 'vip' | 'repeat' | 'prospect' | 'blacklisted'>('all');
  const [sortBy, setSortBy] = useState<CustomerSortBy>('ltv_desc');
  const [customerPage, setCustomerPage] = useState<number>(1);
  const pageSize = 10;

  const totalCustomers = allCustomers.length;
  const blacklistedCount = allCustomers.filter(c => c.isBlacklisted).length;

  const vipCustomersCount = useMemo(() => {
    return allCustomers.filter(c => {
      const custOrders = allOrders.filter(o => o.customerPhone === c.phone || o.customerEmail === c.email);
      const spend = custOrders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);
      return spend >= 15000 || custOrders.length >= 3;
    }).length;
  }, [allCustomers, allOrders]);

  const newRegistrationsCount = useMemo(() => {
    if (regTimeframe === 'all') return allCustomers.length;
    const now = Date.now();
    const timeframeMs: Record<string, number> = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
      '90d': 90 * 24 * 60 * 60 * 1000,
    };
    const limit = timeframeMs[regTimeframe] || timeframeMs['30d'];

    return allCustomers.filter(c => {
      if (!c.createdAt) return false;
      const tTime = new Date(c.createdAt).getTime();
      return !isNaN(tTime) && (now - tTime) <= limit;
    }).length;
  }, [allCustomers, regTimeframe]);

  const filteredCustomers = useMemo(() => {
    return allCustomers.filter((c: Customer) => {
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = !query ||
        (c.name || '').toLowerCase().includes(query) ||
        (c.email || '').toLowerCase().includes(query) ||
        (c.phone || '').includes(query) ||
        (c.address || '').toLowerCase().includes(query) ||
        (c.id || '').toLowerCase().includes(query);

      const matchesDistrict = districtFilter === 'all' || (c.address || '').toLowerCase().includes(districtFilter.toLowerCase());
      const custOrders = allOrders.filter(o => o.customerPhone === c.phone || o.customerEmail === c.email);
      const completedOrders = custOrders.filter(o => o.status !== 'cancelled');
      const spend = completedOrders.reduce((sum, o) => sum + o.total, 0);

      let matchesTier = true;
      if (tierFilter === 'blacklisted') matchesTier = !!c.isBlacklisted;
      else if (tierFilter === 'vip') matchesTier = !c.isBlacklisted && (spend >= 15000 || completedOrders.length >= 3);
      else if (tierFilter === 'repeat') matchesTier = !c.isBlacklisted && completedOrders.length >= 2 && spend < 15000;
      else if (tierFilter === 'prospect') matchesTier = !c.isBlacklisted && completedOrders.length === 0;

      return matchesSearch && matchesDistrict && matchesTier;
    });
  }, [allCustomers, allOrders, searchQuery, districtFilter, tierFilter]);

  const sortedCustomers = useMemo(() => {
    return [...filteredCustomers].sort((a, b) => {
      const aOrders = allOrders.filter(o => o.customerPhone === a.phone || o.customerEmail === a.email);
      const bOrders = allOrders.filter(o => o.customerPhone === b.phone || o.customerEmail === b.email);
      const aLTV = aOrders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);
      const bLTV = bOrders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);

      if (sortBy === 'ltv_desc') return bLTV - aLTV;
      if (sortBy === 'orders_desc') return bOrders.length - aOrders.length;
      if (sortBy === 'name_asc') return (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'newest') return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      if (sortBy === 'risk_desc') {
        const aRisk = a.isBlacklisted ? 100 : (aOrders.filter(o => o.status === 'cancelled').length * 20);
        const bRisk = b.isBlacklisted ? 100 : (bOrders.filter(o => o.status === 'cancelled').length * 20);
        return bRisk - aRisk;
      }
      return 0;
    });
  }, [filteredCustomers, allOrders, sortBy]);

  const totalPages = Math.ceil(sortedCustomers.length / pageSize) || 1;
  const paginatedCustomers = useMemo(() => {
    const start = (customerPage - 1) * pageSize;
    return sortedCustomers.slice(start, start + pageSize);
  }, [sortedCustomers, customerPage, pageSize]);

  useEffect(() => {
    setCustomerPage(1);
  }, [searchQuery, districtFilter, tierFilter, sortBy]);

  const handleExportCSV = () => {
    if (sortedCustomers.length === 0) {
      triggerStatus(t('cust_no_export_err'), 'error');
      return;
    }

    const headers = ['Customer ID', 'Full Name', 'Email Address', 'Mobile Number', 'Delivery Address', 'Risk Index (%)', 'Lifetime Spend (LKR)', 'Total Orders', 'Status', 'Registration Date'];
    const rows = sortedCustomers.map((c: Customer) => {
      const cOrders = allOrders.filter(o => o.customerPhone === c.phone || o.customerEmail === c.email);
      const ltv = cOrders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);
      const cancels = cOrders.filter(o => o.status === 'cancelled').length;
      const returned = cOrders.filter(o => (o.fulfillment_status as any) === 'returned' || (o.fulfillment_status as any) === 'refunded').length;
      const riskScore = Math.min(100, c.isBlacklisted ? 100 : cancels * 15 + returned * 30);

      return [
        c.id,
        `"${(c.name || '').replace(/"/g, '""')}"`,
        `"${(c.email || '').replace(/"/g, '""')}"`,
        `"${(c.phone || '').replace(/"/g, '""')}"`,
        `"${(c.address || '').replace(/"/g, '""')}"`,
        riskScore,
        ltv,
        cOrders.length,
        c.isBlacklisted ? 'Blacklisted' : 'Active',
        c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `customer_directory_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerStatus(`${t('cust_export_csv_done_1')} ${sortedCustomers.length} ${t('cust_export_csv_done_2')}`, 'success');
  };

  return {
    regTimeframe, setRegTimeframe,
    searchQuery, setSearchQuery,
    districtFilter, setDistrictFilter,
    tierFilter, setTierFilter,
    sortBy, setSortBy,
    customerPage, setCustomerPage,
    pageSize, totalPages,
    totalCustomers, blacklistedCount, vipCustomersCount, newRegistrationsCount,
    sortedCustomers, paginatedCustomers,
    handleExportCSV
  };
}
