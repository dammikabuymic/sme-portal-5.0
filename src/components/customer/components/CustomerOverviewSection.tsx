import React from 'react';
import {
  ArrowRight,
  Heart,
  Lock,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  Search,
  UserCheck
} from 'lucide-react';
import { Customer, Order, ReturnRequest } from '../../../types';
import {
  extractCustomerStructuredAddress,
  parseAndFormatPhone
} from '../../../utils/customerFormatters';

export type CustomerDashboardSection =
  | 'overview'
  | 'orders'
  | 'tracking'
  | 'returns'
  | 'support'
  | 'profile';

interface CustomerOverviewSectionProps {
  customer: Customer;
  orders: Order[];
  returnRequests: ReturnRequest[];
  wishlistCount?: number;
  onNavigate: (section: CustomerDashboardSection) => void;
  onEditProfile: () => void;
  onOpenWishlist?: () => void;
  onSearchInvoice: (order: Order) => void;
  onOpenBankSlipModal: (order: Order) => void;
  tr: (key: string, fallback: string) => string;
}

export function CustomerOverviewSection({
  customer,
  orders,
  returnRequests,
  wishlistCount = 0,
  onNavigate,
  onEditProfile,
  onOpenWishlist,
  onSearchInvoice,
  onOpenBankSlipModal,
  tr
}: CustomerOverviewSectionProps) {
  const formattedPhone = parseAndFormatPhone(customer.phone);
  const structuredAddress = extractCustomerStructuredAddress(customer);
  const fullName =
    customer.firstName && customer.surname
      ? `${customer.firstName} ${customer.surname}`
      : customer.name || customer.email;

  const customerOrderIds = new Set(orders.map((o) => o.id));
  const myReturns = returnRequests.filter((r) => customerOrderIds.has(r.orderId));
  const activeOrdersCount = orders.filter(
    (o) => o.fulfillment_status !== 'delivered' && o.status !== 'delivered' && o.status !== 'cancelled'
  ).length;
  const totalSpent = orders.reduce((acc, o) => acc + (Number(o.total) || 0), 0);
  const recentOrders = orders.slice(0, 3);

  const isPhoneLocked =
    Boolean(formattedPhone.mobile) &&
    customer.mobileLocked !== false &&
    customer.mobileChangeStatus !== 'approved';

  return (
    <div className="space-y-6 text-left">
      {/* 4-Column Account Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="min-w-0 text-left p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-emerald-300 dark:hover:border-emerald-700 transition cursor-pointer"
        >
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
            {tr('cust_metric_total_orders', 'Total Orders')}
          </span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-1 block">
            {orders.length}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1 block">
            LKR {totalSpent.toLocaleString('en-US', { minimumFractionDigits: 2 })} spent
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-left p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-emerald-300 dark:hover:border-emerald-700 transition cursor-pointer"
        >
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
            {tr('cust_metric_active_orders', 'In Progress')}
          </span>
          <span className="text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono tabular-nums mt-1 block">
            {activeOrdersCount}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            {activeOrdersCount > 0 ? tr('cust_view_active_hint', 'View fulfillment status') : tr('cust_all_fulfilled_hint', 'All orders fulfilled')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('returns')}
          className="text-left p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-emerald-300 dark:hover:border-emerald-700 transition cursor-pointer"
        >
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
            {tr('cust_metric_returns', 'Returns & RMA')}
          </span>
          <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-1 block">
            {myReturns.length}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            {tr('cust_manage_returns_hint', 'Claims & refunds')}
          </span>
        </button>

        {onOpenWishlist ? (
          <button
            type="button"
            onClick={onOpenWishlist}
            id="dashboard-open-wishlist-btn"
            className="text-left p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-rose-300 dark:hover:border-rose-800 transition cursor-pointer"
          >
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
              <span>{tr('my_saved_wishlist', 'Saved Wishlist')}</span>
              <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            </span>
            <span className="text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-1 block">
              {wishlistCount}
            </span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1 inline-flex items-center gap-1">
              <span>{tr('view_wishlist_btn', 'Open Wishlist')}</span>
              <ArrowRight className="w-3 h-3" />
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('tracking')}
            className="text-left p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-emerald-300 dark:hover:border-emerald-700 transition cursor-pointer"
          >
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
              <span>{tr('track_order_nav', 'Track Order')}</span>
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </span>
            <span className="text-sm font-semibold text-slate-900 dark:text-white mt-2 block">
              {tr('lookup_by_receipt_id', 'Receipt Lookup')}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              {tr('cust_lookup_hint', 'Check invoice or bank slip')}
            </span>
          </button>
        )}
      </div>

      {/* Contact & Delivery Snapshot */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              {tr('cust_account_details_heading', 'Contact & Delivery Details')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {tr('cust_account_details_sub', 'Primary customer identity and default courier destination synced with checkout.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onEditProfile}
            className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold rounded-xl border-0 cursor-pointer transition whitespace-normal sm:whitespace-nowrap break-words max-w-full self-start sm:self-auto"
          >
            {tr('edit_profile_btn', 'Manage Profile')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{tr('cust_account_holder', 'Account Holder')}</span>
            </span>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{fullName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 break-words">{customer.email}</p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{tr('phone_number_label', 'Phone Number')}</span>
            </span>
            <p className="text-sm font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
              {formattedPhone.mobile || formattedPhone.displayMain}
            </p>
            {formattedPhone.displaySub && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {formattedPhone.displaySub}
              </p>
            )}
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
              {isPhoneLocked && <Lock className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />}
              <span>
                {isPhoneLocked
                  ? tr('mobile_locked_text', 'Locked to account')
                  : customer.mobileChangeStatus === 'pending'
                    ? `${tr('change_pending_prefix', 'Change pending')}: ${customer.requestedPhone}`
                    : tr('mobile_verified_text', 'Verified contact')}
              </span>
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{tr('delivery_address_label', 'Delivery Address')}</span>
            </span>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
              {structuredAddress.displayAddress || tr('not_provided', 'Not provided')}
            </p>
          </div>
        </div>
      </section>

      {/* Recent Orders Preview */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight break-words">
              {tr('recent_orders_heading', 'Recent Orders')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
              {tr('recent_orders_sub', 'Latest purchases and payment verification status.')}
            </p>
          </div>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 bg-transparent border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full"
            >
              <span>{tr('view_all_orders_btn', 'View All Orders')}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <Package className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {tr('no_orders_found_title', 'No Orders Yet')}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr('no_orders_found_desc', 'Orders placed with your customer account will appear here.')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentOrders.map((order) => {
              const payUp = String(order.payment_status || '').toUpperCase();
              const needsBankSlip =
                order.paymentMethod === 'bank_transfer' &&
                payUp !== 'VERIFIED' &&
                payUp !== 'PAID';

              return (
                <div
                  key={order.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        Order #{order.id}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="capitalize font-medium text-slate-700 dark:text-slate-300">
                        {order.fulfillment_status || 'processing'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {(order.items || []).length} {(order.items || []).length === 1 ? 'item' : 'items'} ·{' '}
                      {order.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : order.paymentMethod?.toUpperCase()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 max-w-full">
                    <span className="text-xs font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                      LKR {Number(order.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                    {needsBankSlip && (
                      <button
                        type="button"
                        onClick={() => onOpenBankSlipModal(order)}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full transition"
                      >
                        {order.bankSlipUrl ? 'Update Slip' : 'Upload Slip'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSearchInvoice(order)}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full transition"
                    >
                      {tr('view_invoice_receipt_btn', 'Receipt')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Help Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs">
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-900 dark:text-white">
            {tr('cust_need_help_title', 'Need assistance with a delivery or product?')}
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            {tr('cust_need_help_desc', 'Open a support ticket or track an order reference anytime.')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            onClick={() => onNavigate('support')}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl border-0 cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full transition"
          >
            {tr('contact_store_support_btn', 'Contact Store Support')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('returns')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl cursor-pointer whitespace-normal sm:whitespace-nowrap break-words max-w-full transition"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('returns_nav', 'Returns')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
