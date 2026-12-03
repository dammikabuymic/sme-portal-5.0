import { useState } from 'react';
import { Customer, StoreDatabase } from '../../../types';
import {
  validateCustomerName,
  validateCustomerEmail,
  validateCustomerPhone
} from '../../../utils/dataValidation';
import { checkPasswordCriteria, checkClientPasswordWeakness } from '../../customer/components/PasswordStrengthIndicator';
import { generateUserId } from '../../../utils/idGenerator';
import { authFetchJson, formatAuthError } from '../../../utils/authFetch';
import { useWishlistAvailabilityAndOtp } from './useWishlistAvailabilityAndOtp';

export interface UseWishlistCustomerAuthProps {
  isOpen: boolean;
  onClose: () => void;
  db: StoreDatabase;
  wishlist: string[];
  onSuccessLoginOrRegister: (customer: Customer) => void;
  onRedirectToDashboard?: () => void;
}

export function useWishlistCustomerAuth({
  onClose,
  db,
  wishlist,
  onSuccessLoginOrRegister
}: UseWishlistCustomerAuthProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [pendingChangePassword, setPendingChangePassword] = useState<{
    token?: string;
    user: any;
    customerObj: Customer;
  } | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state - Separated First Name and Surname
  const [regFirstName, setRegFirstName] = useState('');
  const [regSurname, setRegSurname] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const {
    emailCheckStatus,
    setEmailCheckStatus,
    phoneCheckStatus,
    setPhoneCheckStatus,
    otpModal,
    setOtpModal,
    phoneVerified,
    setPhoneVerified,
    handleCheckEmailAvailability,
    handleCheckPhoneAvailability,
    handleStartOtp,
    handleVerifyOtp
  } = useWishlistAvailabilityAndOtp(regEmail, regPhone);

  // Real-time validations
  const fNameVal = regFirstName ? validateCustomerName(regFirstName, 'First Name') : { isValid: true };
  const sNameVal = regSurname ? validateCustomerName(regSurname, 'Surname') : { isValid: true };
  const emailVal = regEmail ? validateCustomerEmail(regEmail) : { isValid: true };
  const phoneVal = regPhone ? validateCustomerPhone(regPhone, 'Mobile') : { isValid: true };

  // Password validation criteria
  const passChecks = checkPasswordCriteria(regPassword);
  const isPasswordStrong = passChecks.length && passChecks.upper && passChecks.lower && passChecks.number && passChecks.symbol;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!loginEmail.trim() || !loginPassword) {
      setAuthError('Email and password are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/customer/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword })
      });

      if (ok && data?.success && (data?.token || data?.user)) {
        try {
          sessionStorage.removeItem('customerToken');
        } catch {}

        const existingCust = (db.customers || []).find(
          c => c.email.toLowerCase() === data.user.email.toLowerCase()
        );

        const customerWishlist = Array.isArray(existingCust?.wishlist) ? existingCust.wishlist : [];
        const mergedWishlist = Array.from(new Set([...wishlist, ...customerWishlist]));

        const cust: Customer = {
          ...(existingCust || {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            phone: '',
            address: '',
            totalSpent: 0,
            createdAt: new Date().toISOString()
          }),
          wishlist: mergedWishlist
        };

        if (data.user?.mustChangePassword) {
          try {
            if (data.token) sessionStorage.setItem('customerToken', data.token);
            sessionStorage.setItem('last_active_timestamp', String(Date.now()));
          } catch {}
          setPendingChangePassword({
            token: data.token,
            user: data.user,
            customerObj: cust
          });
          return;
        }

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
          if (data.token) {
            sessionStorage.setItem('customerToken', data.token);
          }
          sessionStorage.setItem('last_active_timestamp', String(Date.now()));
        } catch {}

        // Sync to backend customer record
        const syncHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
        if (data.token) syncHeaders['Authorization'] = `Bearer ${data.token}`;
        fetch('/api/v1/customers', {
          method: 'POST',
          headers: syncHeaders,
          credentials: 'include',
          body: JSON.stringify(cust)
        }).catch(() => {});

        setSuccessMessage(`Welcome back, ${cust.name}! Your wishlist is saved.`);
        setTimeout(() => {
          onSuccessLoginOrRegister(cust);
          onClose();
        }, 1000);
      } else {
        setAuthError(errorMessage || data?.error || 'Invalid credentials. Please verify your password and try again.');
      }
    } catch (err: any) {
      setAuthError(formatAuthError(err, 'Authentication server could not be reached. Please check your connection.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordChangeComplete = (newToken?: string) => {
    if (!pendingChangePassword) return;
    const { customerObj, token } = pendingChangePassword;
    const finalToken = newToken || token;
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

    const syncHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (finalToken) syncHeaders['Authorization'] = `Bearer ${finalToken}`;
    fetch('/api/v1/customers', {
      method: 'POST',
      headers: syncHeaders,
      credentials: 'include',
      body: JSON.stringify(customerObj)
    }).catch(() => {});

    setPendingChangePassword(null);
    setSuccessMessage(`Password updated! Your wishlist items are saved to ${customerObj.email}.`);
    setTimeout(() => {
      onSuccessLoginOrRegister(customerObj);
      onClose();
    }, 600);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const fVal = validateCustomerName(regFirstName, 'First Name');
    if (!fVal.isValid) {
      setAuthError(fVal.error || 'Please enter a valid First Name.');
      return;
    }

    const sVal = validateCustomerName(regSurname, 'Surname');
    if (!sVal.isValid) {
      setAuthError(sVal.error || 'Please enter a valid Surname.');
      return;
    }

    const emailValidation = validateCustomerEmail(regEmail);
    if (!emailValidation.isValid) {
      setAuthError(emailValidation.error || 'Please provide a valid email address.');
      return;
    }

    const phoneValidation = validateCustomerPhone(regPhone, 'Mobile');
    if (!phoneValidation.isValid) {
      setAuthError(phoneValidation.error || 'Please enter a valid mobile phone number.');
      return;
    }

    if (regPassword.length < 8) {
      setAuthError('Password must be at least 8 characters in length.');
      return;
    }

    if (!isPasswordStrong) {
      setAuthError('Password must include uppercase, lowercase, numbers, and symbols.');
      return;
    }

    const clientWeakness = checkClientPasswordWeakness(regPassword, {
      email: regEmail.trim(),
      name: `${fVal.normalized || regFirstName} ${sVal.normalized || regSurname}`.trim()
    });
    if (clientWeakness) {
      setAuthError(clientWeakness);
      return;
    }

    const fullName = `${fVal.normalized} ${sVal.normalized}`.trim();

    setIsSubmitting(true);
    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/customer/register', {
        method: 'POST',
        body: JSON.stringify({
          email: emailValidation.normalized,
          password: regPassword,
          name: fullName,
          firstName: fVal.normalized,
          surname: sVal.normalized,
          phone: phoneValidation.normalized,
          whatsappNumber: phoneValidation.normalized
        })
      });

      if (!ok || !data?.success) {
        setAuthError(errorMessage || data?.error || 'Registration failed. Please check your information and try again.');
        setIsSubmitting(false);
        return;
      }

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
        sessionStorage.removeItem('customerToken');
        if (data.token) {
          sessionStorage.setItem('customerToken', data.token);
        }
        sessionStorage.setItem('last_active_timestamp', String(Date.now()));
      } catch {}

      const newCustId = data?.user?.id || generateUserId();
      const newCust: Customer = {
        id: newCustId,
        name: fullName,
        firstName: fVal.normalized || regFirstName.trim(),
        surname: sVal.normalized || regSurname.trim(),
        email: emailValidation.normalized || regEmail.trim(),
        phone: phoneValidation.normalized || regPhone.trim(),
        whatsappNumber: phoneValidation.normalized || regPhone.trim(),
        wishlist: [...wishlist],
        totalSpent: 0,
        createdAt: new Date().toISOString()
      };

      const syncHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (data.token) syncHeaders['Authorization'] = `Bearer ${data.token}`;
      fetch('/api/v1/customers', {
        method: 'POST',
        headers: syncHeaders,
        credentials: 'include',
        body: JSON.stringify(newCust)
      }).catch(() => {});

      setSuccessMessage(`Account created! Your wishlist items are now saved to ${newCust.email}.`);
      setTimeout(() => {
        onSuccessLoginOrRegister(newCust);
        onClose();
      }, 1000);
    } catch (err: any) {
      setAuthError(formatAuthError(err, 'Registration service could not be reached. Please check your connection.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    mode,
    setMode,
    isSubmitting,
    authError,
    setAuthError,
    successMessage,
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    showLoginPassword,
    setShowLoginPassword,
    regFirstName,
    setRegFirstName,
    regSurname,
    setRegSurname,
    regEmail,
    setRegEmail,
    regPhone,
    setRegPhone,
    regPassword,
    setRegPassword,
    showRegPassword,
    setShowRegPassword,
    emailCheckStatus,
    setEmailCheckStatus,
    phoneCheckStatus,
    setPhoneCheckStatus,
    otpModal,
    setOtpModal,
    phoneVerified,
    setPhoneVerified,
    fNameVal,
    sNameVal,
    emailVal,
    phoneVal,
    passChecks,
    isPasswordStrong,
    handleCheckEmailAvailability,
    handleCheckPhoneAvailability,
    handleStartOtp,
    handleVerifyOtp,
    handleLoginSubmit,
    handleRegisterSubmit,
    pendingChangePassword,
    handlePasswordChangeComplete
  };
}
