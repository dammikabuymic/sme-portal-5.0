import React from 'react';
import { Heart, ArrowRight } from 'lucide-react';
import { Customer, StoreDatabase } from '../../../types';
import { PasswordChangeScreen } from '../../auth/PasswordChangeScreen';
import { authFetchJson } from '../../../utils/authFetch';

interface CustomerAdminSessionBlockCardProps {
  onClearAdminSession: () => void;
  onClose?: () => void;
}

export const CustomerAdminSessionBlockCard: React.FC<CustomerAdminSessionBlockCardProps> = ({
  onClearAdminSession,
  onClose
}) => (
  <div className="py-12 px-4 max-w-md mx-auto">
    <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-8 text-center space-y-5 shadow-lg">
      <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center mx-auto text-lg font-black">
        403
      </div>
      <div className="space-y-2">
        <h2 className="text-lg font-black text-slate-900 dark:text-white">
          Administrative Session Active
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          The Customer Portal cannot be used while an administrative session is active. Please sign out of the administrative session first to sign in as a Customer.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={async () => {
            const tok = (() => {
              try { return sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || ''; } catch { return ''; }
            })();
            const logoutHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
            if (tok) logoutHeaders.Authorization = `Bearer ${tok}`;
            await fetch('/api/v1/auth/logout', {
              method: 'POST',
              headers: logoutHeaders,
              credentials: 'include',
              body: JSON.stringify({ reason: 'switch_to_customer_portal' })
            }).catch(() => {});
            try {
              sessionStorage.removeItem('isAdminLoggedIn');
              sessionStorage.removeItem('isSuperAdminLoggedIn');
              sessionStorage.removeItem('admin_portal_active');
              sessionStorage.removeItem('superadmin_portal_active');
              sessionStorage.removeItem('csrlmpToken');
              sessionStorage.removeItem('adminToken');
              sessionStorage.removeItem('token');
              sessionStorage.removeItem('csrlmpLicensePlan');
              sessionStorage.removeItem('currentUser');
            } catch {}
            onClearAdminSession();
          }}
          className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition cursor-pointer border-0"
        >
          Sign Out Admin Session
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition cursor-pointer border-0"
        >
          Return to Storefront
        </button>
      </div>
    </div>
  </div>
);

interface CustomerMandatoryPasswordChangeProps {
  pending: { token: string; user: any };
  db: StoreDatabase;
  onComplete: (cust: Customer) => void;
}

export const CustomerMandatoryPasswordChange: React.FC<CustomerMandatoryPasswordChangeProps> = ({
  pending,
  db,
  onComplete
}) => (
  <PasswordChangeScreen
    token={pending.token}
    portalScope="customer"
    isMandatory={true}
    userEmail={pending.user?.email}
    reason="Please configure your personal password to complete sign in."
    onSuccess={async (newToken, updatedUser) => {
      const finalToken = newToken || pending.token;
      try {
        sessionStorage.removeItem('isAdminLoggedIn');
        sessionStorage.removeItem('isSuperAdminLoggedIn');
        sessionStorage.removeItem('admin_portal_active');
        sessionStorage.removeItem('superadmin_portal_active');
        sessionStorage.removeItem('csrlmpToken');
        sessionStorage.removeItem('adminToken');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('csrlmpLicensePlan');
        sessionStorage.removeItem('currentUser');
        if (finalToken) {
          sessionStorage.setItem('customerToken', finalToken);
        }
        sessionStorage.setItem('last_active_timestamp', String(Date.now()));
      } catch {}

      const u = { ...(pending.user || {}), ...(updatedUser || {}) };
      const existingCust = (db.customers || []).find(
        c => c.email.toLowerCase() === String(u.email || '').toLowerCase()
      );

      let hydratedCust: any = null;
      if (finalToken) {
        try {
          const profRes = await authFetchJson('/api/v1/auth/customer/profile', {
            headers: { Authorization: `Bearer ${finalToken}` },
            retryOnNetworkError: true
          });
          const resolvedProfile = profRes.data?.profile || profRes.data?.customer;
          if (profRes.ok && profRes.data?.success && resolvedProfile) {
            hydratedCust = resolvedProfile;
          }
        } catch {}
      }

      onComplete(hydratedCust || existingCust || {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        address: u.address || '',
        totalSpent: 0,
        createdAt: new Date().toISOString()
      });
    }}
  />
);

interface CustomerSavedWishlistBannerProps {
  wishlistCount?: number;
  onOpenWishlist: () => void;
  tr: (key: string, fallback: string) => string;
}

export const CustomerSavedWishlistBanner: React.FC<CustomerSavedWishlistBannerProps> = ({
  wishlistCount,
  onOpenWishlist,
  tr
}) => (
  <div className="bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900/40 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div className="flex items-center gap-3.5">
      <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-100 dark:border-rose-900/50 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
        <Heart className="w-5 h-5 fill-rose-500" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            {tr('my_saved_wishlist', 'My Saved Wishlist')}
          </h3>
          <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300">
            {wishlistCount || 0} {(wishlistCount === 1 ? tr('item_singular', 'item') : tr('items_plural', 'items'))}
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
          {tr('saved_wishlist_desc', 'Saved products synced with your Customer account.')}
        </p>
      </div>
    </div>

    <button
      type="button"
      onClick={onOpenWishlist}
      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 dark:bg-emerald-650 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition shadow-2xs cursor-pointer border-0 shrink-0"
      id="dashboard-open-wishlist-btn"
    >
      <span>{tr('view_wishlist_btn', 'View Wishlist')}</span>
      <ArrowRight className="w-3.5 h-3.5 text-rose-400" />
    </button>
  </div>
);
