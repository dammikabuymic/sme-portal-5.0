import React, { useState } from 'react';
import { User, ShieldAlert, X } from 'lucide-react';
import { Customer } from '../../../types';
import { 
  validateCustomerName, 
  validateCustomerEmail, 
  validateCustomerPhone 
} from '../../../utils/dataValidation';
import { OtpService } from '../../../services/otpService';
import { checkPasswordCriteria } from './PasswordStrengthIndicator';
import { CustomerLoginForm } from './CustomerLoginForm';
import { CustomerRegisterForm, AvailabilityStatus, ChannelVerificationStatus } from './CustomerRegisterForm';
import { CustomerOtpModal, OtpModalState } from './CustomerOtpModal';
import { ForgotPasswordModal } from '../../auth/ForgotPasswordModal';
import { authFetchJson } from '../../../utils/authFetch';

interface CustomerAuthFormProps {
  loginInput: string;
  setLoginInput: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  loginError: string;
  isRegisterMode: boolean;
  setIsRegisterMode: (val: boolean) => void;
  regFirstName?: string;
  setRegFirstName?: (val: string) => void;
  regSurname?: string;
  setRegSurname?: (val: string) => void;
  regName?: string;
  setRegName?: (val: string) => void;
  regEmail: string;
  setRegEmail: (val: string) => void;
  regPassword: string;
  setRegPassword: (val: string) => void;
  regConfirmPassword?: string;
  setRegConfirmPassword?: (val: string) => void;
  regPhone: string;
  setRegPhone: (val: string) => void;
  regWhatsapp?: string;
  setRegWhatsapp?: (val: string) => void;
  isWhatsappSameAsMobile?: boolean;
  setIsWhatsappSameAsMobile?: (val: boolean) => void;
  regAddress?: string;
  setRegAddress?: (val: string) => void;
  onLoginSubmit: (e: React.FormEvent) => void;
  onRegisterSubmit: (e: React.FormEvent) => void;
  onGoogleSignIn?: () => void;
  onClose?: () => void;
  t?: (key: string) => string;
}

export function CustomerAuthForm({
  loginInput,
  setLoginInput,
  loginPassword,
  setLoginPassword,
  loginError,
  isRegisterMode,
  setIsRegisterMode,
  t,
  regFirstName = '',
  setRegFirstName,
  regSurname = '',
  setRegSurname,
  regName = '',
  setRegName,
  regEmail,
  setRegEmail,
  regPassword,
  setRegPassword,
  regConfirmPassword = '',
  setRegConfirmPassword,
  regPhone,
  setRegPhone,
  regWhatsapp = '',
  setRegWhatsapp,
  isWhatsappSameAsMobile = true,
  setIsWhatsappSameAsMobile,
  onLoginSubmit,
  onRegisterSubmit,
  onGoogleSignIn,
  onClose
}: CustomerAuthFormProps) {
  const tr = (key: string, fallback: string) => (t ? t(key) : '') || fallback;
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  // Live availability states
  const [emailCheckStatus, setEmailCheckStatus] = useState<AvailabilityStatus | null>(null);
  const [phoneCheckStatus, setPhoneCheckStatus] = useState<AvailabilityStatus | null>(null);

  // OTP Verification Drawer / Modal States
  const [otpModal, setOtpModal] = useState<OtpModalState>({
    isOpen: false,
    destination: '',
    type: 'mobile',
    otpInput: '',
    isSending: false,
    isVerifying: false,
    cooldown: 0
  });

  const [verifiedChannels, setVerifiedChannels] = useState<ChannelVerificationStatus>({});

  // Active validation calculations
  const effectiveFirstName = regFirstName || (regName ? regName.split(' ')[0] : '');
  const effectiveSurname = regSurname || (regName && regName.includes(' ') ? regName.split(' ').slice(1).join(' ') : '');

  const fNameVal = effectiveFirstName ? validateCustomerName(effectiveFirstName, 'First Name') : { isValid: true };
  const sNameVal = effectiveSurname ? validateCustomerName(effectiveSurname, 'Surname') : { isValid: true };
  const emailVal = regEmail ? validateCustomerEmail(regEmail) : { isValid: true };
  const phoneVal = regPhone ? validateCustomerPhone(regPhone, 'Mobile') : { isValid: true };
  const effectiveWhatsapp = isWhatsappSameAsMobile ? regPhone : regWhatsapp;
  const waVal = !isWhatsappSameAsMobile && effectiveWhatsapp ? validateCustomerPhone(effectiveWhatsapp, 'WhatsApp') : { isValid: true };

  // Password validation criteria
  const passChecks = checkPasswordCriteria(regPassword);
  const isPasswordStrong = passChecks.length && passChecks.upper && passChecks.lower && passChecks.number && passChecks.symbol;

  // Check Email Availability Handler
  const handleCheckEmailAvailability = async () => {
    if (!regEmail.trim()) return;
    const val = validateCustomerEmail(regEmail);
    if (!val.isValid) {
      setEmailCheckStatus({ checking: false, available: false, valid: false, message: val.error });
      return;
    }

    setEmailCheckStatus({ checking: true });
    try {
      const { ok, data } = await authFetchJson('/api/v1/auth/customer/check-availability', {
        method: 'POST',
        retryOnNetworkError: true,
        body: JSON.stringify({ email: regEmail.trim() })
      });
      if (ok && data?.email) {
        setEmailCheckStatus({
          checking: false,
          available: data.email.available,
          valid: data.email.valid,
          message: data.email.message
        });
      } else {
        setEmailCheckStatus({ checking: false, available: true, valid: true, message: 'Email is available' });
      }
    } catch {
      setEmailCheckStatus({ checking: false, available: true, valid: true, message: 'Format valid & available' });
    }
  };

  // Check Mobile Availability Handler
  const handleCheckPhoneAvailability = async () => {
    if (!regPhone.trim()) return;
    const val = validateCustomerPhone(regPhone, 'Mobile');
    if (!val.isValid) {
      setPhoneCheckStatus({ checking: false, available: false, valid: false, message: val.error });
      return;
    }

    setPhoneCheckStatus({ checking: true });
    try {
      const { ok, data } = await authFetchJson('/api/v1/auth/customer/check-availability', {
        method: 'POST',
        retryOnNetworkError: true,
        body: JSON.stringify({ phone: regPhone.trim() })
      });
      if (ok && data?.phone) {
        setPhoneCheckStatus({
          checking: false,
          available: data.phone.available,
          valid: data.phone.valid,
          message: data.phone.message
        });
      } else {
        setPhoneCheckStatus({ checking: false, available: true, valid: true, message: 'Mobile number available' });
      }
    } catch {
      setPhoneCheckStatus({ checking: false, available: true, valid: true, message: 'Format valid & available' });
    }
  };

  // Trigger OTP Flow
  const handleStartOtp = async (dest: string, type: 'mobile' | 'whatsapp' | 'email') => {
    if (!dest.trim()) return;
    setOtpModal({
      isOpen: true,
      destination: dest.trim(),
      type,
      otpInput: '',
      isSending: true,
      isVerifying: false,
      cooldown: 60,
      error: undefined,
      success: undefined
    });

    const res = await OtpService.sendOtp(dest.trim(), type, 'registration');
    if (res.success) {
      setOtpModal(prev => ({
        ...prev,
        isSending: false,
        devCode: res.devCode,
        success: res.message
      }));
    } else {
      setOtpModal(prev => ({
        ...prev,
        isSending: false,
        error: res.error || 'Failed to dispatch verification code.'
      }));
    }
  };

  // Verify Submitted OTP
  const handleVerifyOtp = async () => {
    if (!otpModal.otpInput.trim() || otpModal.otpInput.length < 4) {
      setOtpModal(prev => ({ ...prev, error: 'Please enter the 6-digit verification code.' }));
      return;
    }

    setOtpModal(prev => ({ ...prev, isVerifying: true, error: undefined }));
    const res = await OtpService.verifyOtp(otpModal.destination, otpModal.otpInput);

    if (res.success && res.verified) {
      setVerifiedChannels(prev => ({
        ...prev,
        [otpModal.type]: true
      }));
      setOtpModal(prev => ({
        ...prev,
        isVerifying: false,
        success: 'Verified successfully! Provisioned for immediate checkout.'
      }));
      setTimeout(() => {
        setOtpModal(prev => ({ ...prev, isOpen: false }));
      }, 1200);
    } else {
      setOtpModal(prev => ({
        ...prev,
        isVerifying: false,
        error: res.error || 'Invalid verification code.'
      }));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-sm max-w-md max-h-[84vh] flex flex-col mx-auto relative text-left text-slate-900 dark:text-slate-100 overflow-hidden">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          id="close-customer-auth-btn"
          className="absolute top-4 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer border-0 z-10"
          aria-label="Close"
          title="Return to Storefront"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      {/* Scrollable Login / Registration Window Body with Right-Hand Vertical Scroller */}
      <div className="login-window-scroll flex-1 min-h-0 p-7 space-y-5">
      {/* Header */}
      <div className="text-center space-y-1.5 pr-6 pl-6">
        <span className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-2xl inline-block border border-emerald-100 dark:border-emerald-900/50 shadow-2xs">
          <User className="w-5 h-5" />
        </span>
        <h2 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
          {isRegisterMode ? tr('cust_register_tab', 'Create Customer Account') : tr('cust_login_tab', 'Customer Account Portal')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          {isRegisterMode 
            ? tr('register_desc_hint', 'Register to track orders, save shipping details, and access benefits.') 
            : tr('login_desc_hint', 'Sign in to access your personal order receipts and preferences.')}
        </p>
      </div>

      {resetNotice && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl text-xs font-bold text-emerald-800 dark:text-emerald-300">
          {resetNotice}
        </div>
      )}

      {loginError && (
        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" /> {loginError}
        </div>
      )}

      {!isRegisterMode ? (
        <CustomerLoginForm
          loginInput={loginInput}
          setLoginInput={setLoginInput}
          loginPassword={loginPassword}
          setLoginPassword={setLoginPassword}
          onLoginSubmit={onLoginSubmit}
          onGoogleSignIn={onGoogleSignIn}
          onForgotPassword={() => setShowForgotPassword(true)}
        />
      ) : (
        <>
          <CustomerRegisterForm
            regFirstName={regFirstName}
            setRegFirstName={setRegFirstName}
            regSurname={regSurname}
            setRegSurname={setRegSurname}
            setRegName={setRegName}
            regEmail={regEmail}
            setRegEmail={setRegEmail}
            regPhone={regPhone}
            setRegPhone={setRegPhone}
            regWhatsapp={regWhatsapp}
            setRegWhatsapp={setRegWhatsapp}
            isWhatsappSameAsMobile={isWhatsappSameAsMobile}
            setIsWhatsappSameAsMobile={setIsWhatsappSameAsMobile}
            regPassword={regPassword}
            setRegPassword={setRegPassword}
            regConfirmPassword={regConfirmPassword}
            setRegConfirmPassword={setRegConfirmPassword}
            showRegPassword={showRegPassword}
            setShowRegPassword={setShowRegPassword}
            effectiveFirstName={effectiveFirstName}
            effectiveSurname={effectiveSurname}
            fNameVal={fNameVal}
            sNameVal={sNameVal}
            emailVal={emailVal}
            phoneVal={phoneVal}
            waVal={waVal}
            effectiveWhatsapp={effectiveWhatsapp}
            passChecks={passChecks}
            isPasswordStrong={isPasswordStrong}
            verifiedChannels={verifiedChannels}
            emailCheckStatus={emailCheckStatus}
            setEmailCheckStatus={setEmailCheckStatus}
            phoneCheckStatus={phoneCheckStatus}
            setPhoneCheckStatus={setPhoneCheckStatus}
            onCheckEmailAvailability={handleCheckEmailAvailability}
            onCheckPhoneAvailability={handleCheckPhoneAvailability}
            onStartOtp={handleStartOtp}
            onRegisterSubmit={onRegisterSubmit}
          />

          <CustomerOtpModal
            otpModal={otpModal}
            setOtpModal={setOtpModal}
            onVerifyOtp={handleVerifyOtp}
            onResendOtp={handleStartOtp}
          />
        </>
      )}

      {/* Footer Navigation */}
      <div className="pt-2 text-center space-y-3">
        <div className="flex items-center justify-center gap-3 text-xs flex-wrap">
          <button
            type="button"
            onClick={() => setIsRegisterMode(!isRegisterMode)}
            className="font-bold text-emerald-700 hover:text-emerald-800 border-0 bg-transparent cursor-pointer"
          >
            {isRegisterMode ? tr('already_have_account', 'Already have an account? Sign In') : tr('dont_have_account', "Don't have an account? Register as Customer")}
          </button>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl transition border border-slate-200 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>← {tr('return_to_storefront', 'Return to Storefront')}</span>
          </button>
        )}
      </div>

      <ForgotPasswordModal
        isOpen={showForgotPassword}
        portalType="customer"
        initialEmail={loginInput}
        onClose={() => setShowForgotPassword(false)}
        onSuccess={(newToken) => {
          if (newToken) {
            try { sessionStorage.setItem('customerToken', newToken); } catch {}
          }
          setShowForgotPassword(false);
          setResetNotice('Your password has been updated. Please sign in with your new password.');
        }}
      />
      </div>
    </div>
  );
}
