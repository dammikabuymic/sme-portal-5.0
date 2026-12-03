import React from 'react';
import { 
  X, 
  AlertCircle, 
  CheckCircle2, 
  LogIn, 
  Heart, 
  ExternalLink,
  UserPlus
} from 'lucide-react';
import { Customer, StoreDatabase } from '../../../types';
import { WishlistLoginForm } from './WishlistLoginForm';
import { WishlistRegisterForm } from './WishlistRegisterForm';
import { WishlistOtpModal } from './WishlistOtpModal';
import { useWishlistCustomerAuth } from '../hooks/useWishlistCustomerAuth';
import { PasswordChangeScreen } from '../../auth/PasswordChangeScreen';

interface WishlistCustomerAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  db: StoreDatabase;
  wishlist: string[];
  onSuccessLoginOrRegister: (customer: Customer) => void;
  onRedirectToDashboard?: () => void;
}

export function WishlistCustomerAuthModal(props: WishlistCustomerAuthModalProps) {
  const {
    isOpen,
    onClose,
    onRedirectToDashboard
  } = props;

  const auth = useWishlistCustomerAuth(props);

  if (!isOpen) return null;

  if (auth.pendingChangePassword) {
    return (
      <PasswordChangeScreen
        token={auth.pendingChangePassword.token}
        portalScope="customer"
        isMandatory={true}
        userEmail={auth.pendingChangePassword.user?.email}
        reason="A new personal password is required on your first login to save your wishlist."
        onSuccess={auth.handlePasswordChangeComplete}
      />
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wishlist-auth-modal-title"
      className="login-window-viewport fixed inset-0 z-60 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white w-full max-w-md max-h-[88vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-500 via-rose-600 to-emerald-700 px-6 py-5 text-white flex items-center justify-between relative shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
              <Heart className="w-5 h-5 fill-white" />
            </div>
            <div>
              <h3 id="wishlist-auth-modal-title" className="text-base font-extrabold text-white leading-tight">
                {auth.mode === 'login' ? 'Sign In to Save Wishlist' : 'Create Account to Save Wishlist'}
              </h3>
              <p className="text-xs text-rose-100 font-medium">
                Keep your favorite items saved across all your devices
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition border-0 bg-transparent cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switchers */}
        <div className="grid grid-cols-2 p-1.5 bg-slate-100 border-b border-slate-200 text-xs font-bold text-center shrink-0">
          <button
            type="button"
            onClick={() => {
              auth.setAuthError('');
              auth.setMode('login');
            }}
            className={`py-2 rounded-lg transition cursor-pointer border-0 ${
              auth.mode === 'login' 
                ? 'bg-white text-slate-900 shadow-xs' 
                : 'text-slate-500 hover:text-slate-900 bg-transparent'
            }`}
          >
            <LogIn className="w-3.5 h-3.5 inline mr-1" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              auth.setAuthError('');
              auth.setMode('register');
            }}
            className={`py-2 rounded-lg transition cursor-pointer border-0 ${
              auth.mode === 'register' 
                ? 'bg-white text-slate-900 shadow-xs' 
                : 'text-slate-500 hover:text-slate-900 bg-transparent'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 inline mr-1" />
            New Account
          </button>
        </div>

        <div className="login-window-scroll flex-1 min-h-0 p-6">
          {/* Error banner */}
          {auth.authError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{auth.authError}</span>
            </div>
          )}

          {/* Success banner */}
          {auth.successMessage && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{auth.successMessage}</span>
            </div>
          )}

          {auth.mode === 'login' ? (
            <WishlistLoginForm
              loginEmail={auth.loginEmail}
              setLoginEmail={auth.setLoginEmail}
              loginPassword={auth.loginPassword}
              setLoginPassword={auth.setLoginPassword}
              showLoginPassword={auth.showLoginPassword}
              setShowLoginPassword={auth.setShowLoginPassword}
              isSubmitting={auth.isSubmitting}
              onLoginSubmit={auth.handleLoginSubmit}
              onSwitchToRegister={() => {
                auth.setAuthError('');
                auth.setMode('register');
              }}
            />
          ) : (
            <WishlistRegisterForm
              regFirstName={auth.regFirstName}
              setRegFirstName={auth.setRegFirstName}
              regSurname={auth.regSurname}
              setRegSurname={auth.setRegSurname}
              regEmail={auth.regEmail}
              setRegEmail={auth.setRegEmail}
              regPhone={auth.regPhone}
              setRegPhone={auth.setRegPhone}
              regPassword={auth.regPassword}
              setRegPassword={auth.setRegPassword}
              showRegPassword={auth.showRegPassword}
              setShowRegPassword={auth.setShowRegPassword}
              isSubmitting={auth.isSubmitting}
              fNameVal={auth.fNameVal}
              sNameVal={auth.sNameVal}
              emailVal={auth.emailVal}
              phoneVal={auth.phoneVal}
              passChecks={auth.passChecks}
              isPasswordStrong={auth.isPasswordStrong}
              emailCheckStatus={auth.emailCheckStatus}
              setEmailCheckStatus={auth.setEmailCheckStatus}
              phoneCheckStatus={auth.phoneCheckStatus}
              setPhoneCheckStatus={auth.setPhoneCheckStatus}
              phoneVerified={auth.phoneVerified}
              setPhoneVerified={auth.setPhoneVerified}
              onCheckEmailAvailability={auth.handleCheckEmailAvailability}
              onCheckPhoneAvailability={auth.handleCheckPhoneAvailability}
              onStartOtp={auth.handleStartOtp}
              onRegisterSubmit={auth.handleRegisterSubmit}
              onSwitchToLogin={() => {
                auth.setAuthError('');
                auth.setMode('login');
              }}
            />
          )}

          {/* Customer Portal Link if requested */}
          {onRedirectToDashboard && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Already have account?</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRedirectToDashboard();
                }}
                className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:text-emerald-700 bg-transparent border-0 cursor-pointer p-0"
              >
                <span>Customer Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* OTP Modal */}
        <WishlistOtpModal
          otpModal={auth.otpModal}
          setOtpModal={auth.setOtpModal}
          onStartOtp={auth.handleStartOtp}
          onVerifyOtp={auth.handleVerifyOtp}
        />
      </div>
    </div>
  );
}

export default WishlistCustomerAuthModal;
