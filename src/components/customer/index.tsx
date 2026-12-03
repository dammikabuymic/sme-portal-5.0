import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutGrid,
  Package,
  Search,
  RotateCcw,
  MessageSquare,
  User,
  LogOut,
  ArrowLeft,
  Heart,
  ChevronRight
} from 'lucide-react';
import { CustomerDashboardProps } from './types';
import { useCustomerState } from './useCustomerState';
import { CustomerAuthForm } from './components/CustomerAuthForm';
import { CustomerProfileHeader } from './components/CustomerProfileHeader';
import { CustomerOrdersList } from './components/CustomerOrdersList';
import { CustomerLookupBox } from './components/CustomerLookupBox';
import { CustomerBankSlipModal } from './components/CustomerBankSlipModal';
import { CustomerReturnModal } from './components/CustomerReturnModal';
import { CustomerReturnsSection } from './components/CustomerReturnsSection';
import { CustomerInquiriesSection } from './components/CustomerInquiriesSection';
import {
  CustomerOverviewSection,
  CustomerDashboardSection
} from './components/CustomerOverviewSection';
import {
  CustomerAdminSessionBlockCard,
  CustomerMandatoryPasswordChange
} from './components/CustomerPortalGuards';
import { Order, ReturnRequest } from '../../types';
import { OrderService } from '../../services/orderService';
import { authFetchJson } from '../../utils/authFetch';
import { isStaffOrAdminRole } from '../../utils/rbac';
import { getT } from '../admin/adminHelpers';

export default function CustomerDashboard(props: CustomerDashboardProps) {
  const activeLang = props.activeLanguage || (props.db?.config?.adminDefaultLanguage as any) || 'en';
  const t = props.t || getT(activeLang);
  const tr = (key: string, fallback: string) => t(key) || fallback;
  const state = useCustomerState(props);
  const [activeTab, setActiveTab] = useState<CustomerDashboardSection>('overview');
  const [bankSlipModalOrder, setBankSlipModalOrder] = useState<Order | null>(null);
  const [returnModalOrder, setReturnModalOrder] = useState<Order | null>(null);
  const [serverOrders, setServerOrders] = useState<Order[]>([]);
  const [activeAdminRoleBlock, setActiveAdminRoleBlock] = useState<string | null>(() => {
    try {
      const currentRole = JSON.parse(sessionStorage.getItem('currentUser') || '{}')?.role;
      const hasAdminFlag =
        sessionStorage.getItem('isAdminLoggedIn') === 'true' ||
        sessionStorage.getItem('isSuperAdminLoggedIn') === 'true' ||
        Boolean(sessionStorage.getItem('csrlmpToken'));
      if (isStaffOrAdminRole(currentRole)) {
        return currentRole;
      }
      if (hasAdminFlag && !sessionStorage.getItem('customerToken')) {
        return 'Administrator';
      }
    } catch {}
    return null;
  });

  useEffect(() => {
    const adminToken =
      typeof window !== 'undefined'
        ? sessionStorage.getItem('csrlmpToken') ||
          sessionStorage.getItem('adminToken') ||
          sessionStorage.getItem('token')
        : null;
    if (!adminToken && !activeAdminRoleBlock) return;
    let mounted = true;
    const headers: Record<string, string> = {};
    if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
    authFetchJson('/api/v1/auth/me?portalScope=customer', { headers, retryOnNetworkError: true })
      .then(({ ok, status, data }) => {
        if (!mounted) return;
        if (
          status === 403 &&
          (data?.code === 'FORBIDDEN_ROLE_MISMATCH' ||
            data?.code === 'FORBIDDEN_SEPARATION_OF_DUTIES')
        ) {
          setActiveAdminRoleBlock(data?.error || 'Administrative session active');
        } else if (ok && data?.user?.role === 'Customer') {
          setActiveAdminRoleBlock(null);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [props.loggedCustomer?.email]);

  useEffect(() => {
    if (!props.loggedCustomer || activeAdminRoleBlock) {
      setServerOrders([]);
      return;
    }

    if (typeof props.onRefreshDb === 'function') {
      props.onRefreshDb();
    }

    OrderService.fetchOrders({
      search: props.loggedCustomer.email || props.loggedCustomer.phone || undefined
    })
      .then((fetched) => {
        setServerOrders(Array.isArray(fetched) ? fetched : []);
      })
      .catch(() => {
        setServerOrders([]);
      });
  }, [props.loggedCustomer?.email, props.loggedCustomer?.phone]);

  const allCombinedOrders = useMemo(() => {
    const local = props.db.orders || [];
    const mergedMap = new Map<string, Order>();
    local.forEach((o) => mergedMap.set(o.id, o));
    serverOrders.forEach((o) => mergedMap.set(o.id, o));
    return Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }, [props.db.orders, serverOrders]);

  const customerOrders = useMemo(() => {
    if (!props.loggedCustomer) return [];
    const custEmail = (props.loggedCustomer.email || '').toLowerCase().trim();
    const custPhoneDigits = (props.loggedCustomer.phone || '').replace(/[^0-9]/g, '');
    const normPhoneSuffix = custPhoneDigits.length >= 9 ? custPhoneDigits.slice(-9) : custPhoneDigits;
    const custId = props.loggedCustomer.id;

    return allCombinedOrders.filter((o) => {
      const orderUserId = (o as any).userId || (o as any).customerId;
      const orderEmail = (o.customerEmail || (o as any).email || '').toLowerCase().trim();
      if (custId && orderUserId && orderUserId === custId) return true;
      if (custEmail && orderEmail && orderEmail === custEmail) return true;
      if (normPhoneSuffix && o.customerPhone) {
        const orderPhoneDigits = o.customerPhone.replace(/[^0-9]/g, '');
        if (
          orderPhoneDigits === custPhoneDigits ||
          (orderPhoneDigits.length >= 9 && orderPhoneDigits.slice(-9) === normPhoneSuffix)
        ) {
          return true;
        }
      }
      return false;
    });
  }, [allCombinedOrders, props.loggedCustomer]);

  const customerReturns = useMemo(() => {
    const orderIds = new Set(customerOrders.map((o) => o.id));
    return (props.db.returnRequests || []).filter((r) => orderIds.has(r.orderId));
  }, [customerOrders, props.db.returnRequests]);

  const handleSaveBankSlip = (updatedOrder: Order) => {
    const updatedOrders = (props.db.orders || []).map((o) =>
      o.id === updatedOrder.id ? updatedOrder : o
    );
    props.onSaveDb({
      ...props.db,
      orders: updatedOrders
    });
    setServerOrders((prev) => {
      const hasExisting = prev.some((o) => o.id === updatedOrder.id);
      return hasExisting
        ? prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
        : [updatedOrder, ...prev];
    });
    setBankSlipModalOrder(null);
  };

  const handleReturnSubmitted = (newReturn: ReturnRequest) => {
    const existingReturns = props.db.returnRequests || [];
    const updatedReturns = [newReturn, ...existingReturns.filter((r) => r.id !== newReturn.id)];
    props.onSaveDb({
      ...props.db,
      returnRequests: updatedReturns
    });
    setReturnModalOrder(null);
  };

  if (activeAdminRoleBlock) {
    return (
      <CustomerAdminSessionBlockCard
        onClearAdminSession={() => setActiveAdminRoleBlock(null)}
        onClose={props.onClose}
      />
    );
  }

  if (state.pendingCustomerChangePassword) {
    return (
      <CustomerMandatoryPasswordChange
        pending={state.pendingCustomerChangePassword}
        db={props.db}
        onComplete={(cust) => {
          state.setPendingCustomerChangePassword(null);
          props.onLoginCustomer(cust);
        }}
      />
    );
  }

  if (!props.loggedCustomer) {
    return (
      <div className="py-12 space-y-8">
        <CustomerAuthForm
          loginInput={state.loginInput}
          setLoginInput={state.setLoginInput}
          loginPassword={state.loginPassword}
          setLoginPassword={state.setLoginPassword}
          loginError={state.loginError}
          isRegisterMode={state.isRegisterMode}
          setIsRegisterMode={state.setIsRegisterMode}
          regFirstName={state.regFirstName}
          setRegFirstName={state.setRegFirstName}
          regSurname={state.regSurname}
          setRegSurname={state.setRegSurname}
          regName={state.regName}
          setRegName={state.setRegName}
          regEmail={state.regEmail}
          setRegEmail={state.setRegEmail}
          regPassword={state.regPassword}
          setRegPassword={state.setRegPassword}
          regConfirmPassword={state.regConfirmPassword}
          setRegConfirmPassword={state.setRegConfirmPassword}
          regPhone={state.regPhone}
          setRegPhone={state.setRegPhone}
          regWhatsapp={state.regWhatsapp}
          setRegWhatsapp={state.setRegWhatsapp}
          isWhatsappSameAsMobile={state.isWhatsappSameAsMobile}
          setIsWhatsappSameAsMobile={state.setIsWhatsappSameAsMobile}
          onLoginSubmit={state.handleLoginSubmit}
          onRegisterSubmit={state.handleRegisterSubmit}
          onGoogleSignIn={state.handleGoogleSignIn}
          onClose={props.onClose}
        />

        <div className="max-w-md mx-auto">
          <CustomerLookupBox
            lookupOrderId={state.lookupOrderId}
            setLookupOrderId={state.setLookupOrderId}
            searchedOrder={state.searchedOrder}
            lookupError={state.lookupError}
            onLookupOrder={state.handleLookupOrder}
            onSearchInvoice={props.onSearchInvoice}
            onOpenBankSlipModal={setBankSlipModalOrder}
          />
        </div>

        {bankSlipModalOrder && (
          <CustomerBankSlipModal
            order={bankSlipModalOrder}
            db={props.db}
            isOpen={!!bankSlipModalOrder}
            onClose={() => setBankSlipModalOrder(null)}
            onSaveSlip={handleSaveBankSlip}
          />
        )}
      </div>
    );
  }

  const navItems: {
    id: CustomerDashboardSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'overview', label: tr('cust_nav_overview', 'Overview'), icon: LayoutGrid },
    {
      id: 'orders',
      label: tr('cust_nav_orders', 'Orders'),
      icon: Package,
      count: customerOrders.length
    },
    { id: 'tracking', label: tr('cust_nav_tracking', 'Order Tracking'), icon: Search },
    {
      id: 'returns',
      label: tr('cust_nav_returns', 'Returns & RMA'),
      icon: RotateCcw,
      count: customerReturns.length > 0 ? customerReturns.length : undefined
    },
    { id: 'support', label: tr('cust_nav_support', 'Support & Inquiries'), icon: MessageSquare },
    { id: 'profile', label: tr('cust_nav_profile', 'Profile & Security'), icon: User }
  ];

  const activeNavMeta = navItems.find((item) => item.id === activeTab) || navItems[0];
  const displayName =
    props.loggedCustomer.firstName && props.loggedCustomer.surname
      ? `${props.loggedCustomer.firstName} ${props.loggedCustomer.surname}`
      : props.loggedCustomer.name || props.loggedCustomer.email;
  const storeTitle =
    typeof props.db?.config?.title === 'string'
      ? props.db.config.title
      : props.db?.config?.title?.en || 'Storefront';

  return (
    <div className="customer-dashboard-root max-w-6xl w-full overflow-x-clip mx-auto pb-12 space-y-6 text-left">
      {/* Contextual Top Header Bar */}
      <header className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>{tr('customer_account_breadcrumb', 'Customer Account')}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-white break-words">
              {activeNavMeta.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight break-words max-w-full">
              {displayName}
            </h1>
            <span className="text-xs text-slate-500 dark:text-slate-400 break-words max-w-full">
              {props.loggedCustomer.email}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap max-w-full">
          {props.onClose && (
            <button
              type="button"
              onClick={props.onClose}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('back_to_store_btn', 'Back to Store')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={props.onLogoutCustomer}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('sign_out_btn', 'Sign Out')}</span>
          </button>
        </div>
      </header>

      {/* Mobile Wrapped Navigation Strip */}
      <nav
        aria-label="Customer Dashboard Navigation"
        className="lg:hidden flex flex-wrap items-stretch gap-1.5"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer whitespace-normal sm:whitespace-nowrap break-words text-left max-w-full ${
                isActive
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="break-words">{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={`font-mono tabular-nums text-[11px] shrink-0 ${
                    isActive ? 'text-emerald-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Desktop Left Rail + Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-6 items-start">
        <aside className="hidden lg:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 space-y-1 sticky top-24">
          <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {tr('account_menu_heading', 'Account Sections')}
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition border-0 cursor-pointer text-left ${
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                    : 'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="break-words">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          {props.onOpenWishlist && (
            <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={props.onOpenWishlist}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300 bg-transparent border-0 cursor-pointer transition text-left"
              >
                <span className="flex items-center gap-2.5">
                  <Heart className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{tr('my_saved_wishlist', 'Saved Wishlist')}</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500">
                  {props.wishlistCount ?? 0}
                </span>
              </button>
            </div>
          )}
        </aside>

        <main className="min-w-0 space-y-6">
          {activeTab === 'overview' && (
            <CustomerOverviewSection
              customer={props.loggedCustomer}
              orders={customerOrders}
              returnRequests={props.db.returnRequests || []}
              wishlistCount={props.wishlistCount}
              onNavigate={setActiveTab}
              onEditProfile={() => {
                setActiveTab('profile');
                state.setIsEditingProfile(true);
              }}
              onOpenWishlist={props.onOpenWishlist}
              onSearchInvoice={props.onSearchInvoice}
              onOpenBankSlipModal={setBankSlipModalOrder}
              tr={tr}
            />
          )}

          {activeTab === 'orders' && (
            <CustomerOrdersList
              orders={customerOrders}
              onSearchInvoice={props.onSearchInvoice}
              onShareSmsReceipt={state.handleShareSmsReceipt}
              onRepurchase={props.onRepurchase}
              onOpenBankSlipModal={setBankSlipModalOrder}
              onOpenReturnModal={setReturnModalOrder}
              returnRequests={props.db.returnRequests || []}
              storeTitle={storeTitle}
              renderLocal={props.renderLocal}
              t={t}
            />
          )}

          {activeTab === 'tracking' && (
            <CustomerLookupBox
              lookupOrderId={state.lookupOrderId}
              setLookupOrderId={state.setLookupOrderId}
              searchedOrder={state.searchedOrder}
              lookupError={state.lookupError}
              onLookupOrder={state.handleLookupOrder}
              onSearchInvoice={props.onSearchInvoice}
              onOpenBankSlipModal={setBankSlipModalOrder}
              recentOrders={customerOrders}
              t={t}
            />
          )}

          {activeTab === 'returns' && (
            <CustomerReturnsSection
              orders={customerOrders}
              returnRequests={props.db.returnRequests || []}
              onOpenReturnModal={setReturnModalOrder}
              renderLocal={props.renderLocal}
              t={t}
            />
          )}

          {activeTab === 'support' && (
            <CustomerInquiriesSection
              customer={props.loggedCustomer}
              orders={customerOrders}
              t={t}
            />
          )}

          {activeTab === 'profile' && (
            <CustomerProfileHeader
              customer={props.loggedCustomer}
              onLogout={props.onLogoutCustomer}
              isEditingProfile={state.isEditingProfile}
              setIsEditingProfile={state.setIsEditingProfile}
              profileFirstName={state.profileFirstName}
              setProfileFirstName={state.setProfileFirstName}
              profileSurname={state.profileSurname}
              setProfileSurname={state.setProfileSurname}
              profilePhone={state.profilePhone}
              setProfilePhone={state.setProfilePhone}
              profileAddress={state.profileAddress}
              setProfileAddress={state.setProfileAddress}
              profileAddrHomeNo={state.profileAddrHomeNo}
              setProfileAddrHomeNo={state.setProfileAddrHomeNo}
              profileAddrStreet={state.profileAddrStreet}
              setProfileAddrStreet={state.setProfileAddrStreet}
              profileAddrLine1={state.profileAddrLine1}
              setProfileAddrLine1={state.setProfileAddrLine1}
              profileAddrLine2={state.profileAddrLine2}
              setProfileAddrLine2={state.setProfileAddrLine2}
              profilePostalCode={state.profilePostalCode}
              setProfilePostalCode={state.setProfilePostalCode}
              profileError={state.profileError}
              profileSuccess={state.profileSuccess}
              isSavingProfile={state.isSavingProfile}
              requestedPhone={state.requestedPhone}
              setRequestedPhone={state.setRequestedPhone}
              mobileChangeReason={state.mobileChangeReason}
              setMobileChangeReason={state.setMobileChangeReason}
              mobileReqError={state.mobileReqError}
              mobileReqSuccess={state.mobileReqSuccess}
              isSubmittingMobileReq={state.isSubmittingMobileReq}
              onRequestMobileChange={state.handleRequestMobileChange}
              onSaveProfile={state.handleSaveProfile}
              t={t}
            />
          )}
        </main>
      </div>

      {bankSlipModalOrder && (
        <CustomerBankSlipModal
          order={bankSlipModalOrder}
          db={props.db}
          isOpen={!!bankSlipModalOrder}
          onClose={() => setBankSlipModalOrder(null)}
          onSaveSlip={handleSaveBankSlip}
        />
      )}

      {returnModalOrder && (
        <CustomerReturnModal
          order={returnModalOrder}
          db={props.db}
          isOpen={!!returnModalOrder}
          onClose={() => setReturnModalOrder(null)}
          onReturnSubmitted={handleReturnSubmitted}
          t={t}
          renderLocal={props.renderLocal}
        />
      )}
    </div>
  );
}
