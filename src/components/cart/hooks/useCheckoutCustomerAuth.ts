import { useState, useEffect } from 'react';
import { Customer, StoreDatabase } from '../../../types';
import { 
  validateCustomerName, 
  validateCustomerEmail, 
  validateCustomerPhone 
} from '../../../utils/dataValidation';
import { checkPasswordCriteria } from '../../customer/components/PasswordStrengthIndicator';
import { useCheckoutOtpFlow } from './useCheckoutOtpFlow';
import { useCheckoutAuthActions } from './useCheckoutAuthActions';
import { authFetchJson } from '../../../utils/authFetch';

export interface UseCheckoutCustomerAuthProps {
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

export function useCheckoutCustomerAuth({
  isOpen,
  custName,
  custFirstName = '',
  custSurname = '',
  custEmail,
  custPhone,
  db,
  onSuccessLoginOrRegister
}: UseCheckoutCustomerAuthProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [isChecking, setIsChecking] = useState(true);
  const [registeredMatch, setRegisteredMatch] = useState<{
    registered: boolean;
    matchedBy?: string;
    existingName?: string;
    email?: string;
    phone?: string;
    address?: string;
  } | null>(null);

  // Form states
  const [loginIdentifier, setLoginIdentifier] = useState(custEmail || custPhone || '');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register states - Separated First Name & Surname
  const initialFirstName = custFirstName || (custName ? custName.split(' ')[0] : '');
  const initialSurname = custSurname || (custName && custName.includes(' ') ? custName.split(' ').slice(1).join(' ') : '');
  const [regFirstName, setRegFirstName] = useState(initialFirstName);
  const [regSurname, setRegSurname] = useState(initialSurname);
  const displayName = [initialFirstName, initialSurname].filter(Boolean).join(' ') || custName || '';
  const [regName, setRegName] = useState(displayName);
  const [regEmail, setRegEmail] = useState(custEmail || '');
  const [regPhone, setRegPhone] = useState(custPhone || '');
  const [regWhatsapp, setRegWhatsapp] = useState(custPhone || '');
  const [isWhatsappSameAsMobile, setIsWhatsappSameAsMobile] = useState(true);
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // OTP and availability states via hook
  const otpFlow = useCheckoutOtpFlow();

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [pendingChangePassword, setPendingChangePassword] = useState<{
    token?: string;
    user: any;
    customerObj: Customer;
  } | null>(null);

  // Real-time validations
  const fNameVal = regFirstName ? validateCustomerName(regFirstName, 'First Name') : { isValid: true };
  const sNameVal = regSurname ? validateCustomerName(regSurname, 'Surname') : { isValid: true };
  const emailVal = regEmail ? validateCustomerEmail(regEmail) : { isValid: true };
  const phoneVal = regPhone ? validateCustomerPhone(regPhone, 'Mobile') : { isValid: true };
  const effectiveWhatsapp = isWhatsappSameAsMobile ? regPhone : regWhatsapp;
  const waVal = !isWhatsappSameAsMobile && effectiveWhatsapp ? validateCustomerPhone(effectiveWhatsapp, 'WhatsApp') : { isValid: true };

  // Password validation criteria
  const passChecks = checkPasswordCriteria(regPassword);
  const isPasswordStrong = passChecks.length && passChecks.upper && passChecks.lower && passChecks.number && passChecks.symbol;

  // Check if customer is registered based on entered email and mobile number (runs only on modal open)
  useEffect(() => {
    if (!isOpen) {
      setErrorMessage('');
      setSuccessMessage('');
      return;
    }

    let isMounted = true;
    setIsChecking(true);
    setErrorMessage('');
    setSuccessMessage('');

    const currentEmail = (custEmail || '').trim().toLowerCase();
    const currentPhone = (custPhone || '').trim();
    const rawPhoneDigits = currentPhone.replace(/[^0-9]/g, '');
    const normPhoneSuffix = rawPhoneDigits.length >= 9 ? rawPhoneDigits.slice(-9) : rawPhoneDigits;

    // Check 1: Local db.customers cache
    const existingLocal = (db.customers || []).find((c: Customer) => {
      if (currentEmail && c.email && c.email.toLowerCase().trim() === currentEmail) return true;
      if (normPhoneSuffix && c.phone) {
        const p = c.phone.replace(/[^0-9]/g, '');
        if (p && (p === rawPhoneDigits || (p.length >= 9 && p.slice(-9) === normPhoneSuffix))) {
          return true;
        }
      }
      return false;
    });

    if (existingLocal) {
      const matchType = (currentEmail && existingLocal.email?.toLowerCase().trim() === currentEmail) ? 'email' : 'mobile number';
      if (isMounted) {
        setRegisteredMatch({
          registered: true,
          matchedBy: matchType,
          existingName: existingLocal.name,
          email: existingLocal.email,
          phone: existingLocal.phone,
          address: existingLocal.address
        });
        setMode('login');
        setLoginIdentifier(prev => prev || existingLocal.email || existingLocal.phone || currentEmail || currentPhone);
        setIsChecking(false);
      }
      return;
    }

    // Check 2: Server API endpoint check
    authFetchJson('/api/v1/auth/customer/check', {
      method: 'POST',
      retryOnNetworkError: true,
      body: JSON.stringify({ email: currentEmail, phone: currentPhone })
    })
      .then(({ ok, data }) => {
        if (!isMounted) return;
        if (ok && data && data.registered) {
          setRegisteredMatch(data);
          setMode('login');
          setLoginIdentifier(prev => prev || data.email || data.phone || currentEmail || currentPhone);
        } else {
          setRegisteredMatch({ registered: false });
          setMode('register');
          setRegName(prev => prev || displayName);
          setRegEmail(prev => prev || currentEmail);
          setRegPhone(prev => prev || currentPhone);
          setRegWhatsapp(prev => prev || currentPhone);
          setIsWhatsappSameAsMobile(true);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setRegisteredMatch({ registered: false });
        setMode('register');
        setRegName(prev => prev || displayName);
        setRegEmail(prev => prev || currentEmail);
        setRegPhone(prev => prev || currentPhone);
        setRegWhatsapp(prev => prev || currentPhone);
        setIsWhatsappSameAsMobile(true);
      })
      .finally(() => {
        if (isMounted) setIsChecking(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const {
    handleLoginSubmit,
    handlePasswordChangeComplete,
    handleRegisterSubmit
  } = useCheckoutAuthActions({
    db,
    custPhone,
    loginIdentifier,
    loginPassword,
    regFirstName,
    regSurname,
    regName,
    regEmail,
    regPhone,
    regWhatsapp,
    isWhatsappSameAsMobile,
    regPassword,
    regConfirmPassword,
    passChecks,
    registeredMatch,
    pendingChangePassword,
    setPendingChangePassword,
    setLoading,
    setErrorMessage,
    setSuccessMessage,
    onSuccessLoginOrRegister
  });

  return {
    mode,
    setMode,
    isChecking,
    registeredMatch,
    loginIdentifier,
    setLoginIdentifier,
    loginPassword,
    setLoginPassword,
    showPassword,
    setShowPassword,
    regFirstName,
    setRegFirstName,
    regSurname,
    setRegSurname,
    regName,
    setRegName,
    regEmail,
    setRegEmail,
    regPhone,
    setRegPhone,
    regWhatsapp,
    setRegWhatsapp,
    isWhatsappSameAsMobile,
    setIsWhatsappSameAsMobile,
    regPassword,
    setRegPassword,
    regConfirmPassword,
    setRegConfirmPassword,
    showRegPassword,
    setShowRegPassword,
    emailCheckStatus: otpFlow.emailCheckStatus,
    setEmailCheckStatus: otpFlow.setEmailCheckStatus,
    phoneCheckStatus: otpFlow.phoneCheckStatus,
    setPhoneCheckStatus: otpFlow.setPhoneCheckStatus,
    otpModal: otpFlow.otpModal,
    setOtpModal: otpFlow.setOtpModal,
    verifiedChannels: otpFlow.verifiedChannels,
    loading,
    errorMessage,
    setErrorMessage,
    successMessage,
    fNameVal,
    sNameVal,
    emailVal,
    phoneVal,
    waVal,
    passChecks,
    isPasswordStrong,
    handleCheckEmailAvailability: () => otpFlow.handleCheckEmailAvailability(regEmail),
    handleCheckPhoneAvailability: () => otpFlow.handleCheckPhoneAvailability(regPhone),
    handleStartOtp: otpFlow.handleStartOtp,
    handleVerifyOtp: otpFlow.handleVerifyOtp,
    handleLoginSubmit,
    handleRegisterSubmit,
    pendingChangePassword,
    handlePasswordChangeComplete
  };
}
