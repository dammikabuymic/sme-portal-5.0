import React, { useState } from 'react';
import { AdminPortalProps } from './types';
import { useAdminPortalState } from './useAdminPortalState';
import { SessionTimeoutModal } from './components/SessionTimeoutModal';
import { ConsoleLockScreen } from './components/ConsoleLockScreen';
import { AdminPortalTabRenderer } from './components/AdminPortalTabRenderer';
import {
  MustChangePasswordView,
  PortalAccessDeniedView,
  PortalLoadingView,
  OnboardingPendingView,
  OnboardingFailedView
} from './components/PortalAccessScreens';
import { useSessionTimeout } from '../../../hooks/useSessionTimeout';
import { OnboardingWizard } from '../../onboarding/OnboardingWizard';
import Sidebar from '../Sidebar';
import Header from '../Header';
import MobileNav from '../MobileNav';
import { getT, getRenderLocal } from '../adminHelpers';
import { canAccessTab, isAdminPortalRole } from '../../../utils/rbac';
import { isTabEnabledBySubscription } from '../../../utils/adminViewMode';
import { usePortalQuickActions } from './usePortalQuickActions';
import { AdminViewModeSwitcher } from '../common/AdminViewModeSwitcher';
import { AdminViewFeaturesModal } from '../common/AdminViewFeaturesModal';
import { Lock, Clock, Info } from 'lucide-react';

export function AdminPortal(props: AdminPortalProps) {
  const state = useAdminPortalState(props);
  const quickActions = usePortalQuickActions();
  const [searchQuery, setSearchQuery] = useState('');
  const [maintenanceTenantId, setMaintenanceTenantId] = useState<string | null>(null);
  const [showViewFeaturesModal, setShowViewFeaturesModal] = useState(false);

  const activeLanguage = ((props.activeLanguage || props.lang || props.db?.config?.adminDefaultLanguage || 'en') as 'en' | 'si' | 'ta');
  const renderLocal = props.renderLocal || getRenderLocal(activeLanguage);
  const t = getT(activeLanguage);

  const [liveTimeoutMinutes, setLiveTimeoutMinutes] = useState<number>(() => {
    const initial =
      Number(props.sessionTimeoutMinutes) ||
      Number(props.db?.config?.securitySettings?.sessionTimeoutMinutes) ||
      (typeof window !== 'undefined'
        ? Number(localStorage.getItem('session_timeout_minutes') || sessionStorage.getItem('session_timeout_minutes') || 30)
        : 30);
    return Number.isFinite(initial) && initial >= 1 && initial <= 120 ? Math.round(initial) : 30;
  });

  React.useEffect(() => {
    const next = Number(props.sessionTimeoutMinutes ?? props.db?.config?.securitySettings?.sessionTimeoutMinutes);
    if (Number.isFinite(next) && next >= 1 && next <= 120) {
      setLiveTimeoutMinutes(Math.round(next));
    }
  }, [props.sessionTimeoutMinutes, props.db?.config?.securitySettings?.sessionTimeoutMinutes]);

  React.useEffect(() => {
    let active = true;
    fetch('/api/v1/auth/session-policy', { cache: 'no-store', credentials: 'include' })
      .then(r => r.json().catch(() => ({})))
      .then(data => {
        if (!active) return;
        const val = Number(data?.timeoutMinutes);
        if (data?.success && Number.isFinite(val) && val >= 1 && val <= 120) {
          const clamped = Math.round(val);
          setLiveTimeoutMinutes(clamped);
          try {
            localStorage.setItem('session_timeout_minutes', String(clamped));
            sessionStorage.setItem('session_timeout_minutes', String(clamped));
          } catch {}
        }
      })
      .catch(() => {});

    const onPolicyEvent = (e: Event) => {
      const val = Number((e as CustomEvent)?.detail?.timeoutMinutes);
      if (Number.isFinite(val) && val >= 1 && val <= 120) {
        setLiveTimeoutMinutes(Math.round(val));
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'session_timeout_minutes' && e.newValue) {
        const val = Number(e.newValue);
        if (Number.isFinite(val) && val >= 1 && val <= 120) {
          setLiveTimeoutMinutes(Math.round(val));
        }
      }
    };
    window.addEventListener('session-timeout-updated', onPolicyEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      window.removeEventListener('session-timeout-updated', onPolicyEvent);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const activeToken = typeof window !== 'undefined'
    ? (sessionStorage.getItem('csrlmpToken') || sessionStorage.getItem('adminToken') || sessionStorage.getItem('token') || null)
    : null;

  const session = useSessionTimeout({
    timeoutMinutes: liveTimeoutMinutes,
    onLogout: props.onLogout,
    activeToken,
  });

  const rawUser = typeof window !== 'undefined' ? sessionStorage.getItem('currentUser') : null;
  let currentUser: any = null;
  try {
    if (rawUser) currentUser = JSON.parse(rawUser);
  } catch {}

  const customerSessionPresent = typeof window !== 'undefined' && Boolean(
    sessionStorage.getItem('customerToken') || sessionStorage.getItem('logged_customer')
  );
  const expectedScope = props.superAdminOnly ? 'superadmin' : 'admin';

  const isSyncRoleAllowed = (role?: string | null) => {
    if (!role) return !customerSessionPresent;
    if (props.superAdminOnly) return role === 'SuperAdmin';
    return isAdminPortalRole(role);
  };

  const [portalAuthState, setPortalAuthState] = useState<'verifying' | 'authorized' | 'must_change_password' | 'denied'>(() => {
    if (currentUser?.role === 'Customer') return 'denied';
    if (!activeToken && customerSessionPresent) return 'denied';
    if (currentUser?.role && !isSyncRoleAllowed(currentUser.role)) return 'denied';
    return 'verifying';
  });
  const [mustChangeUser, setMustChangeUser] = useState<any>(null);
  const [portalDenyMessage, setPortalDenyMessage] = useState<string>('');

  React.useEffect(() => {
    let active = true;
    const tokenToVerify = activeToken || (typeof window !== 'undefined' ? sessionStorage.getItem('customerToken') : null);
    if (currentUser?.role === 'Customer' || (!activeToken && customerSessionPresent)) {
      try {
        sessionStorage.removeItem('isAdminLoggedIn');
        sessionStorage.removeItem('isSuperAdminLoggedIn');
        sessionStorage.removeItem('admin_portal_active');
        sessionStorage.removeItem('superadmin_portal_active');
      } catch {}
      setPortalDenyMessage('Customer credentials do not have permission to access administrative consoles.');
      setPortalAuthState('denied');
      return;
    }

    const headers: Record<string, string> = {};
    if (tokenToVerify) headers['Authorization'] = `Bearer ${tokenToVerify}`;

    fetch(`/api/v1/auth/me?portalScope=${encodeURIComponent(expectedScope)}`, {
      headers,
      credentials: 'include'
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        const verifiedRole = data?.user?.role;
        const roleValid = props.superAdminOnly ? verifiedRole === 'SuperAdmin' : isAdminPortalRole(verifiedRole);

        if (res.status === 401 && data?.code === 'SESSION_EXPIRED') {
          props.onLogout?.('inactivity_timeout');
          return;
        }
        if (res.ok && data?.success && roleValid && data?.user?.mustChangePassword) {
          setMustChangeUser(data.user);
          setPortalAuthState('must_change_password');
          return;
        }
        if (!res.ok || !data?.success || !roleValid) {
          try {
            sessionStorage.removeItem('isAdminLoggedIn');
            sessionStorage.removeItem('isSuperAdminLoggedIn');
            sessionStorage.removeItem('admin_portal_active');
            sessionStorage.removeItem('superadmin_portal_active');
          } catch {}
          setPortalDenyMessage(
            data?.error ||
              (props.superAdminOnly
                ? 'This console is strictly restricted to Platform Super Administrators.'
                : 'Access Restricted: Merchant Administrator or Staff credentials required.')
          );
          setPortalAuthState('denied');
          return;
        }
        try {
          sessionStorage.setItem('currentUser', JSON.stringify(data.user));
        } catch {}
        setPortalAuthState('authorized');
      })
      .catch(() => {
        if (!active) return;
        setPortalDenyMessage('Unable to verify authoritative session permissions.');
        setPortalAuthState('denied');
      });

    return () => { active = false; };
  }, [expectedScope, activeToken]);

  if (portalAuthState === 'must_change_password') {
    return (
      <MustChangePasswordView
        activeToken={activeToken}
        expectedScope={expectedScope}
        resolvedUser={mustChangeUser || currentUser || {}}
        superAdminOnly={props.superAdminOnly}
        onSuccess={() => {
          setMustChangeUser(null);
          setPortalAuthState('authorized');
          props.onRefreshDatabase?.();
        }}
      />
    );
  }

  if (currentUser?.role === 'Customer' || (!activeToken && customerSessionPresent) || portalAuthState === 'denied') {
    const isSuperViolation = Boolean(props.superAdminOnly && currentUser?.role && currentUser.role !== 'SuperAdmin');
    return (
      <PortalAccessDeniedView
        superAdminOnly={props.superAdminOnly}
        isSuperViolation={isSuperViolation}
        portalDenyMessage={portalDenyMessage}
        t={t}
        onLogout={props.onLogout}
      />
    );
  }

  if (portalAuthState === 'verifying') {
    return (
      <PortalLoadingView
        message={props.superAdminOnly ? 'Verifying portal session permissions...' : (t('verifying_portal_session') || 'Verifying portal session permissions...')}
      />
    );
  }

  if (!props.superAdminOnly && state.isOnboardingLoading) {
    return <PortalLoadingView message={t('verifying_onboarding_status') || 'Verifying merchant onboarding status...'} />;
  }

  if (!props.superAdminOnly && (state.onboardingStatus === 'PENDING_SETUP' || state.onboardingStatus === 'IN_PROGRESS')) {
    return <OnboardingPendingView onboardingStatus={state.onboardingStatus} t={t} />;
  }

  if (!props.superAdminOnly && state.onboardingStatus === 'FAILED') {
    return <OnboardingFailedView t={t} />;
  }

  return (
    <div className="admin-portal-root min-h-screen w-full max-w-full overflow-x-clip bg-slate-100 flex font-sans text-slate-800 text-left">
        <Sidebar
        superAdminOnly={props.superAdminOnly ?? false}
        activeTab={state.activeTab}
        setActiveTab={state.setActiveTab}
        isCreateMenuOpen={state.isCreateMenuOpen}
        setIsCreateMenuOpen={state.setIsCreateMenuOpen}
        setEditingProduct={quickActions.handleSetEditingProduct}
        setCmsTab={quickActions.handleSetCmsTab}
        setEditingCustomer={quickActions.setEditingCustomer}
        setInventoryAdjustType={quickActions.handleSetInventoryAdjustType}
        db={props.db}
        t={t}
        triggerCentralUpgrade={() => {
          state.setActiveTab('configuration');
          state.setConfigSubTab('limits');
        }}
        purgeUnusedImages={() => {
          state.setActiveTab('cloudinary');
          state.triggerStatus('Open Media Cloud Library to review and clean up unused assets.', 'success');
        }}
        setConfigSubTab={state.setConfigSubTab}
        superAdminSubTab={state.superAdminSubTab}
        setSuperAdminSubTab={state.setSuperAdminSubTab}
        onLogout={props.onLogout}
        effectiveViewMode={state.workspaceState.activeMode}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          db={props.db}
          onSaveDb={props.onSaveDb}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          activeLanguage={activeLanguage}
          onChangeLanguage={props.onChangeLanguage || props.setLang}
          onLogout={() => session.logoutSession('manual_logout')}
          onViewStorefront={props.onViewStorefront}
          onEditLayout={
            !props.superAdminOnly &&
            canAccessTab(currentUser?.role || 'MerchantAdmin', 'select_template') &&
            state.workspaceState.activeMode !== 'basic' &&
            isTabEnabledBySubscription('select_template', props.db.config)
              ? () => state.setActiveTab('select_template')
              : undefined
          }
          superAdminOnly={props.superAdminOnly ?? false}
          renderLocal={renderLocal}
          onLockConsole={session.lockConsole}
          t={t}
        />

        {!props.superAdminOnly && (
          <div className="bg-white/95 border-b border-slate-200/80 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 min-w-0">
              <span className="font-semibold text-slate-800 whitespace-nowrap">
                {state.workspaceState.packagePlan === 'free_trial'
                  ? 'Free Starter Package'
                  : state.workspaceState.packagePlan === 'basic'
                    ? 'Basic Plan'
                    : state.workspaceState.packagePlan === 'pro'
                      ? 'Pro Plan'
                      : 'Enterprise Plan'}
              </span>
              {state.workspaceState.isTrialExpired ? (
                <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Free trial ended — restricted to Basic View until commitment extension or upgrade.</span>
                </span>
              ) : state.workspaceState.isLockedBySuperAdmin ? (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Workspace view locked by Super Admin.</span>
                </span>
              ) : state.workspaceState.maxAllowedMode !== 'complete' ? (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Restricted by Super Admin (max {state.workspaceState.maxAllowedMode === 'moderate' ? 'Moderate' : 'Basic'} View).</span>
                </span>
              ) : state.workspaceState.packagePlan === 'free_trial' && state.workspaceState.trialDaysRemaining !== null ? (
                <span className="text-slate-500 font-mono tabular-nums whitespace-nowrap">
                  · {state.workspaceState.trialDaysRemaining}d trial remaining
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <span className="hidden sm:inline text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                Function View:
              </span>
              <AdminViewModeSwitcher
                workspaceState={state.workspaceState}
                onSelectMode={state.handleChangeAdminViewMode}
                isUpdating={state.isUpdatingViewMode}
                compact
              />
              <button
                type="button"
                data-testid="admin-view-features-btn"
                onClick={() => setShowViewFeaturesModal(true)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                title="Compare features enabled in Basic, Moderate, and Complete views"
              >
                <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>Features</span>
              </button>
            </div>
          </div>
        )}

        {!props.superAdminOnly && (
          <AdminViewFeaturesModal
            isOpen={showViewFeaturesModal}
            onClose={() => setShowViewFeaturesModal(false)}
            workspaceState={state.workspaceState}
            onSelectMode={state.handleChangeAdminViewMode}
            isUpdating={state.isUpdatingViewMode}
          />
        )}

        <main className="flex-1 min-w-0 overflow-y-auto p-2.5 sm:p-4 pb-24 md:p-8 lg:pb-8 space-y-4 sm:space-y-6">
          {state.statusMsg && (
            <div className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-bold border flex flex-wrap items-center justify-center sm:justify-between text-center sm:text-left gap-2 break-words animate-fade-in ${
              state.statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-rose-50 text-rose-900 border-rose-200'
            }`}>
              <span className="min-w-0 break-words">{state.statusMsg.text}</span>
            </div>
          )}

          <AdminPortalTabRenderer
            activeTab={state.activeTab}
            setActiveTab={state.setActiveTab}
            db={props.db}
            onSaveDb={props.onSaveDb}
            activeLanguage={activeLanguage}
            superAdminOnly={props.superAdminOnly}
            superAdminSubTab={state.superAdminSubTab}
            setSuperAdminSubTab={state.setSuperAdminSubTab}
            configSubTab={state.configSubTab}
            setConfigSubTab={state.setConfigSubTab}
            previewLayout={props.previewLayout}
            setPreviewLayout={props.setPreviewLayout}
            triggerStatus={state.triggerStatus}
            isFeatureLimitReached={state.isFeatureLimitReached}
            getFeatureLimit={state.getFeatureLimit}
            triggerCentralUpgrade={() => {
              state.setActiveTab('configuration');
              state.setConfigSubTab('limits');
            }}
            revertToDemoLimits={() => state.syncCentralLimits(false)}
            setCentralLimits={state.setCentralLimits}
            onOpenOnboardingMaintenance={
              props.superAdminOnly
                ? (tenantId?: string) => setMaintenanceTenantId(tenantId || 'TNT-DEF-001')
                : undefined
            }
            globalSearchQuery={searchQuery}
            quickProductIntent={quickActions.productIntent}
            quickCmsIntent={quickActions.cmsIntent}
            quickEditingCustomer={quickActions.editingCustomer}
            setQuickEditingCustomer={quickActions.setEditingCustomer}
            quickInventoryIntent={quickActions.inventoryIntent}
            effectiveViewMode={state.workspaceState.activeMode}
            workspaceState={state.workspaceState}
            onChangeViewMode={state.handleChangeAdminViewMode}
            isUpdatingViewMode={state.isUpdatingViewMode}
          />
        </main>

        <MobileNav
          activeTab={state.activeTab}
          setActiveTab={state.setActiveTab}
          isMobileMoreOpen={state.isMobileMoreOpen}
          setIsMobileMoreOpen={state.setIsMobileMoreOpen}
          db={props.db}
          t={t}
          setEditingProduct={quickActions.handleSetEditingProduct}
          setConfigSubTab={state.setConfigSubTab}
          superAdminSubTab={state.superAdminSubTab}
          setSuperAdminSubTab={state.setSuperAdminSubTab}
          superAdminOnly={props.superAdminOnly ?? false}
          onLogout={() => session.logoutSession('manual_logout')}
          effectiveViewMode={state.workspaceState.activeMode}
          workspaceState={state.workspaceState}
          onChangeViewMode={state.handleChangeAdminViewMode}
          isUpdatingViewMode={state.isUpdatingViewMode}
        />
      </div>

      {props.superAdminOnly && maintenanceTenantId && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs">
          <OnboardingWizard
            mode="superadmin_maintenance"
            initialTenantId={maintenanceTenantId}
            onCloseMaintenance={() => setMaintenanceTenantId(null)}
            onMaintenanceSaved={(res) => {
              state.triggerStatus(
                `Updated configuration for ${res?.tenantId || maintenanceTenantId} (Revision v${res?.revisionVersion || '—'}).`,
                'success'
              );
              props.onRefreshDatabase?.();
            }}
          />
        </div>
      )}

      {session.isWarningModalOpen && (
        <SessionTimeoutModal
          countdownSeconds={session.countdownSeconds}
          totalWarningSeconds={session.warningWindowSeconds}
          isExtending={session.isExtending}
          onStayLoggedIn={session.extendSession}
          onLogout={() => session.logoutSession('inactivity_timeout')}
          t={!props.superAdminOnly ? t : undefined}
        />
      )}

      {session.isScreenLocked && (
        <ConsoleLockScreen
          userName={currentUser?.name || (props.superAdminOnly ? 'Super Administrator' : 'Merchant Administrator')}
          userEmail={currentUser?.email || ''}
          userRole={currentUser?.role || (props.superAdminOnly ? 'SuperAdmin' : 'MerchantAdmin')}
          onUnlock={session.unlockConsole}
          onLogout={() => session.logoutSession('locked_exit')}
          t={!props.superAdminOnly ? t : undefined}
        />
      )}
    </div>
  );
}

export default AdminPortal;
