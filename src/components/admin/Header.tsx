import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Lock,
  ExternalLink,
  ShieldCheck,
  KeyRound,
  AlertTriangle,
  LogOut,
  ChevronDown,
  X,
  Store
} from 'lucide-react';
import { StoreDatabase } from '../../types';
import { PasswordChangeScreen } from '../auth/PasswordChangeScreen';
import { authFetchJson } from '../../utils/authFetch';
import { sanitizeImageUrl } from '../../utils/image/imagePlaceholder';
import { getOptimizedImageUrl, getIsLowBandwidthMode } from '../../utils/lowBandwidthHelper';
import { getIndustryCategoryIcon } from '../home/homeIndustryHelpers';

interface HeaderProps {
  db: StoreDatabase;
  onSaveDb?: (newDb: StoreDatabase) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeLanguage: 'en' | 'si' | 'ta';
  onChangeLanguage?: (lang: 'en' | 'si' | 'ta') => void;
  onLogout?: () => void;
  onViewStorefront?: () => void;
  onEditLayout?: () => void;
  superAdminOnly: boolean;
  renderLocal: (val: any) => string;
  onLockConsole?: () => void;
  t?: (key: string) => string;
}

export default function Header({
  db,
  searchQuery,
  setSearchQuery,
  activeLanguage,
  onChangeLanguage,
  onLogout,
  superAdminOnly,
  renderLocal,
  onLockConsole,
  t
}: HeaderProps) {
  const tr = (key: string, fallback: string) => (!superAdminOnly && t ? (t(key) || fallback) : fallback);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false);
  const [isMandatoryPasswordChange, setIsMandatoryPasswordChange] = useState(false);
  const [expiryWarning, setExpiryWarning] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const isLowBandwidth = getIsLowBandwidthMode();

  useEffect(() => {
    const rawUser = sessionStorage.getItem('currentUser');
    if (rawUser) {
      try {
        const u = JSON.parse(rawUser);
        if (u.email) setCurrentUserEmail(u.email);
        if (u.role) setCurrentUserRole(u.role);
      } catch {}
    }

    const portalScope = superAdminOnly ? 'superadmin' : 'admin';
    const token = sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || null;
    const headers: Record<string, string> = {
      'X-Portal-Scope': portalScope
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    authFetchJson(`/api/v1/auth/me?portalScope=${portalScope}`, {
      headers,
      retryOnNetworkError: true
    })
      .then(({ ok, data }) => {
        if (ok && data?.success && data.user) {
          setCurrentUserEmail(data.user.email);
          if (data.user.role) setCurrentUserRole(data.user.role);
          if (data.user.expiryWarning) {
            setExpiryWarning(data.user.expiryWarning);
          }
          if (data.user.mustChangePassword || data.user.passwordExpired) {
            setExpiryWarning(
              data.user.expiryWarning ||
              (data.user.passwordExpired
                ? 'Security Notice: Your password has expired (3-month policy). Please update it now.'
                : 'A new personal password is required for your first login.')
            );
            setIsMandatoryPasswordChange(true);
            setShowPasswordChangeModal(true);
          }
        }
      })
      .catch(() => {});
  }, [superAdminOnly]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setShowAccountMenu(false);
      }
    };
    if (showAccountMenu) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showAccountMenu]);

  const workspaceTitle = db.config?.title
    ? renderLocal(db.config.title)
    : tr('storefront_workspace_default', 'Storefront Workspace');

  const safeLogoUrl = sanitizeImageUrl(db.config?.logoUrl);
  const showLogoImg = Boolean(safeLogoUrl) && !logoFailed;
  const IndustryFallbackIcon = getIndustryCategoryIcon(db.config?.industry) || Store;

  useEffect(() => {
    setLogoFailed(false);
  }, [db.config?.logoUrl]);

  const userInitial = (currentUserEmail || currentUserRole || 'A').charAt(0).toUpperCase();
  const displayRole = currentUserRole || (superAdminOnly ? 'SuperAdmin' : 'Admin');

  const handleLogoutClick = () => {
    setShowAccountMenu(false);
    if (onLogout) {
      onLogout();
    }
  };

  return (
    <header className="min-h-14 sm:min-h-16 h-auto py-2 sm:py-0 bg-white border-b border-slate-200/90 sticky top-0 z-40 px-2.5 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 w-full max-w-full">
      {/* Left / Top Mobile Centered Zone: Brand Logo + Workspace Context + Quick Search */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 min-w-0 flex-1 w-full sm:w-auto">
        {superAdminOnly ? (
          <div className="flex items-center justify-center sm:justify-start gap-2 min-w-0 w-full sm:w-auto">
            {showLogoImg && safeLogoUrl ? (
              <img
                src={getOptimizedImageUrl(safeLogoUrl, 'Platform Console Logo', isLowBandwidth, 120)}
                alt="Platform Console Logo"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-7 sm:h-8 w-auto max-w-[84px] object-contain rounded-lg border border-indigo-200/70 bg-white p-0.5 shrink-0"
              />
            ) : (
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
            )}
            <div className="min-w-0 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 min-w-0">
                <span className="text-xs sm:text-sm font-extrabold text-slate-900 break-words sm:truncate">
                  Platform Service Console
                </span>
                <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/70 shrink-0">
                  L0 Super Admin
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0 flex-1 w-full">
            {/* Brand Logo + Store Name: Centered on mobile, compact left-aligned on desktop */}
            <div className="flex items-center justify-center sm:justify-start gap-2 min-w-0 max-w-full sm:max-w-[210px] lg:max-w-[260px] shrink-0">
              {showLogoImg && safeLogoUrl ? (
                <img
                  src={getOptimizedImageUrl(safeLogoUrl, workspaceTitle, isLowBandwidth, 160)}
                  alt={workspaceTitle}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="h-7 sm:h-8 w-auto max-w-[90px] sm:max-w-[100px] object-contain rounded-lg border border-slate-200/80 bg-white p-0.5 shrink-0"
                />
              ) : (
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0">
                  <IndustryFallbackIcon className="w-4 h-4" />
                </span>
              )}
              <div className="min-w-0 text-center sm:text-left">
                <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none mb-0.5 truncate">
                  {tr('admin_console_label', 'Admin Console')}
                </p>
                <p className="text-xs font-extrabold text-slate-900 truncate leading-tight max-w-[200px] sm:max-w-full" title={workspaceTitle}>
                  {workspaceTitle}
                </p>
              </div>
            </div>

            <div className="relative flex-1 max-w-full sm:max-w-sm min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('search_orders_sku_buyers', 'Search orders, SKU, buyers...')}
                aria-label={tr('search_orders_sku_buyers', 'Search orders, SKU code, buyers')}
                className="w-full h-8 sm:h-9 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 rounded-lg pl-8 pr-7 text-[11px] sm:text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded bg-transparent border-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right / Mobile Centered Controls: Clean, responsive non-overlapping controls + prominent Log Out */}
      <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-end gap-1.5 sm:gap-2 min-w-0 max-w-full w-full sm:w-auto sm:shrink-0 sm:ml-auto">
        {/* Language Switcher */}
        {!superAdminOnly && (
          <div
            className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 h-8 sm:h-9 shrink-0"
            role="group"
            aria-label={tr('language_switcher_label', 'Admin interface language')}
          >
            {(['en', 'si', 'ta'] as const).map((langOpt) => (
              <button
                key={langOpt}
                type="button"
                onClick={() => onChangeLanguage?.(langOpt)}
                className={`h-6.5 sm:h-7 px-1.5 sm:px-2.5 text-[10px] sm:text-[11px] font-bold rounded-md transition cursor-pointer border-0 whitespace-nowrap ${
                  activeLanguage === langOpt
                    ? 'bg-white text-slate-900 shadow-3xs'
                    : 'bg-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {langOpt === 'en' ? 'EN' : langOpt === 'si' ? 'සිං' : 'தமிழ்'}
              </button>
            ))}
          </div>
        )}

        {/* View Storefront Link */}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 no-underline transition"
          title={tr('preview_public_site', 'View Storefront')}
        >
          <ExternalLink className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="hidden md:inline">{tr('view_storefront_btn', 'View Storefront')}</span>
        </a>

        {/* Password Expiry Notice (compact, never stretches bar) */}
        {expiryWarning && (
          <button
            type="button"
            onClick={() => setShowPasswordChangeModal(true)}
            className="h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
            title={expiryWarning}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="hidden lg:inline">{tr('update_key_short', 'Update Password')}</span>
          </button>
        )}

        {/* Account & Workstation Security Menu */}
        <div className="relative shrink-0" ref={accountMenuRef}>
          <button
            type="button"
            onClick={() => setShowAccountMenu((prev) => !prev)}
            aria-expanded={showAccountMenu}
            aria-haspopup="menu"
            className="h-8 sm:h-9 pl-1.5 pr-2 sm:pr-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer transition whitespace-nowrap"
            title={currentUserEmail || displayRole}
          >
            <span className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-md bg-slate-900 text-white text-[10px] sm:text-[11px] font-bold flex items-center justify-center shrink-0">
              {userInitial}
            </span>
            <span className="hidden lg:inline text-xs font-semibold text-slate-700 max-w-[110px] truncate">
              {displayRole}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {showAccountMenu && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-[min(16rem,calc(100vw-1.5rem))] bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 z-50 text-left"
            >
              <div className="px-3 py-2 border-b border-slate-100 mb-1">
                <p className="text-[11px] font-bold text-slate-900 break-words sm:truncate">
                  {currentUserEmail || displayRole}
                </p>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                  {displayRole}
                </p>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowAccountMenu(false);
                  setShowPasswordChangeModal(true);
                }}
                className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2.5 cursor-pointer bg-transparent border-0 text-left transition"
              >
                <KeyRound className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{tr('change_password_btn', 'Change Password')}</span>
              </button>

              {onLockConsole && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowAccountMenu(false);
                    onLockConsole();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-xs font-semibold text-amber-800 hover:bg-amber-50 flex items-center gap-2.5 cursor-pointer bg-transparent border-0 text-left transition"
                >
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{tr('lock_console_btn', 'Lock Workstation')}</span>
                </button>
              )}

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                role="menuitem"
                onClick={handleLogoutClick}
                className="w-full px-3 py-2 rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer bg-transparent border-0 text-left transition"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>{tr('sign_out', 'Log Out')}</span>
              </button>
            </div>
          )}
        </div>

        <div className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

        {/* Primary Unmistakable Log Out Button */}
        <button
          type="button"
          onClick={handleLogoutClick}
          data-testid="admin-header-logout-btn"
          className="min-h-8 sm:min-h-9 h-auto py-1 sm:py-0 sm:h-9 px-2 sm:px-3 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 whitespace-normal sm:whitespace-nowrap break-words max-w-full cursor-pointer transition"
          title={tr('sign_out', 'Log out of admin workspace')}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>{tr('sign_out', 'Log Out')}</span>
        </button>
      </div>

      {showPasswordChangeModal && (
        <PasswordChangeScreen
          token={sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || undefined}
          portalScope={superAdminOnly ? 'superadmin' : 'admin'}
          isMandatory={isMandatoryPasswordChange}
          userEmail={currentUserEmail || undefined}
          onCancel={isMandatoryPasswordChange ? undefined : () => setShowPasswordChangeModal(false)}
          onSuccess={(newToken) => {
            if (newToken) {
              try { sessionStorage.setItem('csrlmpToken', newToken); } catch {}
            }
            try {
              const raw = sessionStorage.getItem('currentUser');
              if (raw) {
                const parsed = JSON.parse(raw);
                sessionStorage.setItem('currentUser', JSON.stringify({ ...parsed, mustChangePassword: false }));
              }
            } catch {}
            setIsMandatoryPasswordChange(false);
            setShowPasswordChangeModal(false);
            setExpiryWarning(null);
          }}
        />
      )}
    </header>
  );
}

