import React from 'react';
import { 
  Lock, 
  UserCheck, 
  UserPlus, 
  X, 
  AlertCircle, 
  ShieldCheck, 
  CheckCircle2 
} from 'lucide-react';
import { Customer, StoreDatabase } from '../../../types';
import { CheckoutCustomerLoginForm } from './CheckoutCustomerLoginForm';
import { CheckoutCustomerRegisterForm } from './CheckoutCustomerRegisterForm';
import { CheckoutCustomerOtpModal } from './CheckoutCustomerOtpModal';
import { useCheckoutCustomerAuth } from '../hooks/useCheckoutCustomerAuth';
import { PasswordChangeScreen } from '../../auth/PasswordChangeScreen';

interface CheckoutCustomerAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  custName: string;
  custFirstName?: string;
  custSurname?: string;
  custEmail: string;
  custPhone: string;
  custAddress?: string;
  db: StoreDatabase;
  onSuccessLoginOrRegister: (customer: Customer) => void;
  onRedirectToDashboard?: () => void;
}

export function CheckoutCustomerAuthModal(props: CheckoutCustomerAuthModalProps) {
  const {
    isOpen,
    onClose,
    custEmail,
    custPhone,
    onRedirectToDashboard
  } = props;

  const auth = useCheckoutCustomerAuth(props);

  if (!isOpen) return null;

  if (auth.pendingChangePassword) {
    return (
      <PasswordChangeScreen
        token={auth.pendingChangePassword.token}
        portalScope="customer"
        isMandatory={true}
        userEmail={auth.pendingChangePassword.user?.email}
        reason="A new personal password is required on your first login before completing your order."
        onSuccess={auth.handlePasswordChangeComplete}
      />
    );
  }

  return (
    <div 
      style={{ backgroundColor: '#090d16', opacity: 1 }}
      className="login-window-viewport fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-[#090d16] animate-in fade-in duration-200"
      aria-modal="true"
      role="dialog"
    >
      <div 
        className="modal-container w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(90dvh,calc(100dvh-3rem))] animate-in zoom-in-95 duration-200"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              {auth.mode === 'login' ? <Lock className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black tracking-tight">
                {auth.mode === 'login' ? 'Customer Sign In Required' : 'Create Customer Account'}
              </h3>
              <p className="text-[11px] text-slate-300">
                Required to complete and confirm your order
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer border-0 bg-transparent"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body with Right-Hand Vertical Scroller */}
        <div className="login-window-scroll flex-1 min-h-0 p-5 sm:p-6 space-y-4 text-left">
          {/* Dynamic Detection Banner */}
          {auth.isChecking ? (
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3 text-xs text-slate-500">
              <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin shrink-0" />
              <span>Checking account registration status...</span>
            </div>
          ) : auth.mode === 'login' ? (
            <div className="p-4 bg-emerald-50/90 border border-emerald-200 rounded-2xl space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs sm:text-[13px]">
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Account Already Registered</span>
              </div>
              <p className="text-xs text-emerald-800/90 leading-relaxed">
                {auth.registeredMatch?.existingName ? (
                  <span>Welcome back, <strong>{auth.registeredMatch.existingName}</strong>! </span>
                ) : null}
                Your mobile number <strong className="font-semibold">{custPhone}</strong> and/or email <strong className="font-semibold">{custEmail}</strong> is already registered with us. Please log in with your password to complete and confirm your order.
              </p>
            </div>
          ) : (
            <div className="p-4 bg-amber-50/90 border border-amber-200 rounded-2xl space-y-1.5">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs sm:text-[13px]">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Account Not Yet Registered</span>
              </div>
              <p className="text-xs text-amber-800/90 leading-relaxed">
                The email <strong className="font-semibold">{custEmail || 'entered'}</strong> and mobile number <strong className="font-semibold">{custPhone || 'entered'}</strong> are not registered with us. Please create your customer account to complete and confirm your order.
              </p>
            </div>
          )}

          {/* Feedback Messages */}
          {auth.errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{auth.errorMessage}</span>
            </div>
          )}

          {auth.successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{auth.successMessage}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {auth.mode === 'login' && !auth.isChecking && (
            <CheckoutCustomerLoginForm
              loginIdentifier={auth.loginIdentifier}
              setLoginIdentifier={auth.setLoginIdentifier}
              loginPassword={auth.loginPassword}
              setLoginPassword={auth.setLoginPassword}
              showPassword={auth.showPassword}
              setShowPassword={auth.setShowPassword}
              loading={auth.loading}
              onLoginSubmit={auth.handleLoginSubmit}
              onSwitchToRegister={() => {
                auth.setErrorMessage('');
                auth.setMode('register');
              }}
              onRedirectToDashboard={onRedirectToDashboard}
            />
          )}

          {/* REGISTRATION FORM */}
          {auth.mode === 'register' && !auth.isChecking && (
            <CheckoutCustomerRegisterForm
              regFirstName={auth.regFirstName}
              setRegFirstName={auth.setRegFirstName}
              regSurname={auth.regSurname}
              setRegSurname={auth.setRegSurname}
              setRegName={auth.setRegName}
              regEmail={auth.regEmail}
              setRegEmail={auth.setRegEmail}
              regPhone={auth.regPhone}
              setRegPhone={auth.setRegPhone}
              regWhatsapp={auth.regWhatsapp}
              setRegWhatsapp={auth.setRegWhatsapp}
              isWhatsappSameAsMobile={auth.isWhatsappSameAsMobile}
              setIsWhatsappSameAsMobile={auth.setIsWhatsappSameAsMobile}
              regPassword={auth.regPassword}
              setRegPassword={auth.setRegPassword}
              regConfirmPassword={auth.regConfirmPassword}
              setRegConfirmPassword={auth.setRegConfirmPassword}
              showRegPassword={auth.showRegPassword}
              setShowRegPassword={auth.setShowRegPassword}
              loading={auth.loading}
              fNameVal={auth.fNameVal}
              sNameVal={auth.sNameVal}
              emailVal={auth.emailVal}
              phoneVal={auth.phoneVal}
              waVal={auth.waVal}
              passChecks={auth.passChecks}
              isPasswordStrong={auth.isPasswordStrong}
              verifiedChannels={auth.verifiedChannels}
              emailCheckStatus={auth.emailCheckStatus}
              setEmailCheckStatus={auth.setEmailCheckStatus}
              phoneCheckStatus={auth.phoneCheckStatus}
              setPhoneCheckStatus={auth.setPhoneCheckStatus}
              onCheckEmailAvailability={auth.handleCheckEmailAvailability}
              onCheckPhoneAvailability={auth.handleCheckPhoneAvailability}
              onStartOtp={auth.handleStartOtp}
              onRegisterSubmit={auth.handleRegisterSubmit}
              onSwitchToLogin={() => {
                auth.setErrorMessage('');
                auth.setMode('login');
              }}
              onRedirectToDashboard={onRedirectToDashboard}
            />
          )}

          {/* Privacy & Trust Badge */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Your customer account allows you to track real-time dispatch, download invoices, and upload bank slips securely.</span>
          </div>

          {/* Inline OTP Verification Modal */}
          <CheckoutCustomerOtpModal
            otpModal={auth.otpModal}
            setOtpModal={auth.setOtpModal}
            onStartOtp={auth.handleStartOtp}
            onVerifyOtp={auth.handleVerifyOtp}
          />
        </div>
      </div>
    </div>
  );
}

export default CheckoutCustomerAuthModal;
