import { useState, useEffect, useRef } from 'react';
import { Customer, Order, Coupon } from '../../../types';
import { CustomersTabProps } from './types';
import { CustomerService } from '../../../services/customerService';
import { authFetchJson, formatAuthError } from '../../../utils/authFetch';
import {
  generateCustomerId,
  generateAuditLogId,
  generateCouponId
} from '../../../utils/idGenerator';
import {
  SRI_LANKAN_DISTRICTS,
  getCleanPhone,
  getWhatsAppLink,
  useCustomerMetricsAndFiltering
} from './useCustomerMetricsAndFiltering';

export function useCustomersState({
  db,
  onSaveDb,
  triggerStatus,
  riskBlacklist,
  setRiskBlacklist,
  setEditingCustomer,
  t,
  initialCustomerId,
  externalSearchQuery
}: CustomersTabProps) {
  const [subTab, setSubTab] = useState<'customers' | 'blacklist'>('customers');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const [selectedCustomerForDetail, setSelectedCustomerForDetail] = useState<Customer | null>(() => {
    if (initialCustomerId) {
      return (db.customers || []).find(c => c.id === initialCustomerId) || null;
    }
    return null;
  });

  const [activeDetailTab, setActiveDetailTab] = useState<'orders' | 'payment_pattern' | 'top_products' | 'crm_promos'>('orders');
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState<Customer | null>(null);
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(null);

  const [expandedCustomerId, setExpandedCustomerId] = useState<string | null>(null);
  const [passwordModalCustomer, setPasswordModalCustomer] = useState<Customer | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [issuedCustomerCredential, setIssuedCustomerCredential] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);

  const [whatsappModalCustomer, setWhatsappModalCustomer] = useState<Customer | null>(null);
  const [whatsappPreset, setWhatsappPreset] = useState<'greeting' | 'bank_slip' | 'shipping' | 'promo' | 'custom'>('greeting');
  const [whatsappCustomMsg, setWhatsappCustomMsg] = useState<string>('');

  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [promoValueInput, setPromoValueInput] = useState<number>(10);
  const [promoTypeInput, setPromoTypeInput] = useState<'percentage' | 'fixed'>('percentage');
  const [codeCopied, setCodeCopied] = useState<boolean>(false);
  const [newCrmNote, setNewCrmNote] = useState<string>('');

  const allCustomers = db.customers || [];
  const allOrders = db.orders || [];

  const metricsAndFilters = useCustomerMetricsAndFiltering(allCustomers, allOrders, t, triggerStatus);
  const lastExtSearchRef = useRef('');

  useEffect(() => {
    if (externalSearchQuery !== undefined && externalSearchQuery !== lastExtSearchRef.current) {
      lastExtSearchRef.current = externalSearchQuery;
      metricsAndFilters.setSearchQuery(externalSearchQuery);
      metricsAndFilters.setCustomerPage(1);
    }
  }, [externalSearchQuery]);

  const handleSaveCustomer = async (customer: Partial<Customer>) => {
    let updatedCustomers = [...(db.customers || [])];
    const isNew = !customer.id;
    const newId = customer.id || generateCustomerId();
    const { password: _discardPwd, ...safeCustomerFields } = customer as any;
    let customerToSave = {
      ...safeCustomerFields,
      id: newId,
      createdAt: customer.createdAt || new Date().toISOString()
    } as Customer;

    try {
      const savedFromApi = await CustomerService.saveCustomer(customerToSave);
      if (savedFromApi && savedFromApi.id) {
        customerToSave = { ...customerToSave, ...savedFromApi };
      }
    } catch (apiErr: any) {
      console.warn('[CustomerService] Fallback to local store save:', apiErr.message);
    }

    const finalId = customerToSave.id || newId;

    if (isNew) {
      updatedCustomers.push(customerToSave);
    } else {
      updatedCustomers = updatedCustomers.map(c => c.id === customer.id ? customerToSave : c);
    }

    const updatedDb = { ...db, customers: updatedCustomers };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Store Admin',
      action: isNew ? 'Customer Registered' : 'Customer Profile Updated',
      details: `${isNew ? 'Registered' : 'Updated profile of'} customer: ${customerToSave.name} (${customerToSave.email})`,
      timestamp: new Date().toISOString()
    });

    onSaveDb(updatedDb);
    setEditingCustomer(null);
    if (selectedCustomerForDetail && selectedCustomerForDetail.id === finalId) {
      setSelectedCustomerForDetail(customerToSave);
    }

    if (isNew && customerToSave.email) {
      try {
        const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        const res = await authFetchJson(`/api/v1/customers/${encodeURIComponent(finalId)}/reset-password`, {
          method: 'POST',
          headers,
          body: JSON.stringify({})
        });
        if (res.ok && res.data?.success && res.data?.temporaryPassword) {
          setIssuedCustomerCredential({
            name: customerToSave.name,
            email: customerToSave.email,
            password: res.data.temporaryPassword
          });
        }
      } catch {}
    }

    triggerStatus(`${t('cust_saved_1')} "${customerToSave.name}" ${t('cust_saved_2')}`, 'success');
  };

  const handlePasswordChange = async () => {
    const trimmed = newPasswordInput.trim();
    if (!passwordModalCustomer || trimmed.length < 8) {
      triggerStatus(t('cust_enter_valid_pwd') || 'Temporary password must be at least 8 characters long.', 'error');
      return;
    }

    try {
      const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || '';
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const { ok, data, errorMessage } = await authFetchJson(
        `/api/v1/customers/${encodeURIComponent(passwordModalCustomer.id)}/reset-password`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ newPassword: trimmed })
        }
      );

      if (!ok || !data?.success) {
        throw new Error(errorMessage || data?.error || 'Failed to update customer password.');
      }

      const updatedCustomers = (db.customers || []).map(c => {
        if (c.id !== passwordModalCustomer.id) return c;
        const { password: _omit, ...rest } = c as any;
        return rest as Customer;
      });
      const updatedDb = { ...db, customers: updatedCustomers };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Store Admin',
        action: 'Customer Password Reset',
        details: `Issued temporary password (must change on next login) for customer: ${passwordModalCustomer.name} (${passwordModalCustomer.email})`,
        timestamp: new Date().toISOString()
      });

      onSaveDb(updatedDb);
      setIssuedCustomerCredential({
        name: passwordModalCustomer.name,
        email: passwordModalCustomer.email,
        password: data.temporaryPassword || trimmed
      });
      triggerStatus(
        `${t('password_updated_success') || 'Customer temporary password updated.'} Must be changed on next login.`,
        'success'
      );
      setPasswordModalCustomer(null);
      setNewPasswordInput('');
    } catch (err: any) {
      triggerStatus(formatAuthError(err, 'Failed to reset customer password.'), 'error');
    }
  };

  const toggleCustomerBlacklist = async (cust: Customer) => {
    const newStatus = !cust.isBlacklisted;
    try {
      await CustomerService.toggleBlacklist(cust.id, newStatus);
    } catch (apiErr: any) {
      console.warn('[CustomerService] Fallback to local blacklist toggle:', apiErr.message);
    }

    const updatedCustomers = (db.customers || []).map(c => c.id === cust.id ? {
      ...c,
      isBlacklisted: newStatus,
      riskScore: newStatus ? 90 : 10
    } : c);

    const currentList = riskBlacklist || { phones: [], emails: [] };
    let nextPhones = [...(currentList.phones || [])];
    let nextEmails = [...(currentList.emails || [])];

    if (newStatus) {
      if (cust.phone && !nextPhones.includes(cust.phone)) nextPhones.push(cust.phone);
      if (cust.email && !nextEmails.includes(cust.email.toLowerCase())) nextEmails.push(cust.email.toLowerCase());
    } else {
      if (cust.phone) nextPhones = nextPhones.filter(v => v !== cust.phone);
      if (cust.email) nextEmails = nextEmails.filter(v => v !== cust.email.toLowerCase());
    }

    setRiskBlacklist({ phones: nextPhones, emails: nextEmails });

    const updatedDb = { ...db, customers: updatedCustomers };
    if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
    updatedDb.auditLogs.unshift({
      id: generateAuditLogId(),
      user: 'Security Sentinel',
      action: newStatus ? 'Customer Blacklisted' : 'Customer Whitelisted',
      details: `Security status for "${cust.name}" changed to ${newStatus ? 'BLACKLISTED' : 'ACTIVE'}.`,
      timestamp: new Date().toISOString()
    });
    onSaveDb(updatedDb);

    if (selectedCustomerForDetail && selectedCustomerForDetail.id === cust.id) {
      setSelectedCustomerForDetail({ ...selectedCustomerForDetail, isBlacklisted: newStatus });
    }

    triggerStatus(`${t('cust_blacklisted_1')} "${cust.name}" ${newStatus ? t('cust_blacklisted_2') : t('cust_whitelisted_2')}`, 'success');
  };

  const handleMobileChangeDecision = async (
    cust: Customer,
    action: 'approve_apply' | 'approve_unlock' | 'reject' | 'lock' | 'clear' | 'reset'
  ) => {
    try {
      const updatedCustomer = await CustomerService.decideMobileChange(cust.id, action);
      const updatedCustomers = (db.customers || []).map(c =>
        c.id === cust.id ? { ...c, ...updatedCustomer } : c
      );
      const updatedDb = { ...db, customers: updatedCustomers };
      if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
      updatedDb.auditLogs.unshift({
        id: generateAuditLogId(),
        user: 'Admin',
        action: `Mobile Number Decision (${action})`,
        details: `Mobile lock/change action "${action}" applied for ${cust.name} (${cust.email || cust.phone})`,
        timestamp: new Date().toISOString()
      });
      onSaveDb(updatedDb);
      if (selectedCustomerForDetail && selectedCustomerForDetail.id === cust.id) {
        setSelectedCustomerForDetail({ ...selectedCustomerForDetail, ...updatedCustomer });
      }
      const msgMap: Record<string, string> = {
        approve_apply: `${t('cust_mobile_approve_apply_1')} ${updatedCustomer.phone} ${t('cust_mobile_approve_apply_2')} "${cust.name}".`,
        approve_unlock: `${t('cust_mobile_approve_unlock')} "${cust.name}".`,
        reject: `${t('cust_mobile_reject')} "${cust.name}".`,
        lock: `${t('cust_mobile_lock')} "${cust.name}".`,
        clear: `${t('cust_mobile_clear')} "${cust.name}".`,
        reset: `${t('cust_mobile_clear')} "${cust.name}".`
      };
      triggerStatus(msgMap[action] || t('cust_mobile_updated_fallback'), 'success');
    } catch (err: any) {
      triggerStatus(err?.message || t('cust_mobile_update_err'), 'error');
    }
  };

  const handleGenerateAndSavePromo = (cust: Customer) => {
    const code = promoCodeInput.trim() || `VIP-${(cust.name || 'CLIENT').toUpperCase().replace(/[^A-Z]/g, '').substring(0, 6)}-${promoValueInput}${promoTypeInput === 'percentage' ? 'PCT' : 'LKR'}`;
    const newCoupon: Coupon = {
      id: generateCouponId(),
      code: code.toUpperCase(),
      name: `${t('cust_vip_offer_prefix')} ${cust.name}`,
      description: `${t('cust_vip_offer_desc_prefix')} ${cust.name}`,
      discountType: promoTypeInput,
      discountValue: promoValueInput,
      isActive: true,
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    };

    const existingCoupons = db.coupons || [];
    const updatedCoupons = [...existingCoupons.filter(c => c.code !== code.toUpperCase()), newCoupon];
    onSaveDb({ ...db, coupons: updatedCoupons });
    setPromoCodeInput(code.toUpperCase());
    triggerStatus(`${t('cust_coupon_gen_1')} "${code.toUpperCase()}" ${t('cust_coupon_gen_2')}`, 'success');
  };

  return {
    subTab, setSubTab,
    viewMode, setViewMode,
    selectedCustomerForDetail, setSelectedCustomerForDetail,
    activeDetailTab, setActiveDetailTab,
    selectedCustomerForHistory, setSelectedCustomerForHistory,
    activeInvoiceOrder, setActiveInvoiceOrder,
    expandedCustomerId, setExpandedCustomerId,
    passwordModalCustomer, setPasswordModalCustomer,
    newPasswordInput, setNewPasswordInput,
    issuedCustomerCredential, setIssuedCustomerCredential,
    whatsappModalCustomer, setWhatsappModalCustomer,
    whatsappPreset, setWhatsappPreset,
    whatsappCustomMsg, setWhatsappCustomMsg,
    promoCodeInput, setPromoCodeInput,
    promoValueInput, setPromoValueInput,
    promoTypeInput, setPromoTypeInput,
    codeCopied, setCodeCopied,
    newCrmNote, setNewCrmNote,
    sriLankanDistricts: SRI_LANKAN_DISTRICTS,
    allCustomers, allOrders,
    ...metricsAndFilters,
    getCleanPhone, getWhatsAppLink,
    handleSaveCustomer, handlePasswordChange,
    toggleCustomerBlacklist, handleMobileChangeDecision, handleGenerateAndSavePromo
  };
}
