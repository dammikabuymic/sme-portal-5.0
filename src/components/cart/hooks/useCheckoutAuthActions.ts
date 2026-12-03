import React from 'react';
import { Customer, StoreDatabase } from '../../../types';
import {
  validateCustomerName,
  validateCustomerEmail,
  validateCustomerPhone
} from '../../../utils/dataValidation';
import { PasswordCriteria, checkClientPasswordWeakness } from '../../customer/components/PasswordStrengthIndicator';
import { generateCustomerId, generateUserId } from '../../../utils/idGenerator';
import { authFetchJson, formatAuthError } from '../../../utils/authFetch';

interface UseCheckoutAuthActionsParams {
  db: StoreDatabase;
  custPhone: string;
  loginIdentifier: string;
  loginPassword: string;
  regFirstName: string;
  regSurname: string;
  regName: string;
  regEmail: string;
  regPhone: string;
  regWhatsapp: string;
  isWhatsappSameAsMobile: boolean;
  regPassword: string;
  regConfirmPassword: string;
  passChecks: PasswordCriteria;
  registeredMatch: {
    registered: boolean;
    matchedBy?: string;
    existingName?: string;
    email?: string;
    phone?: string;
    address?: string;
  } | null;
  pendingChangePassword: { token?: string; user: any; customerObj: Customer } | null;
  setPendingChangePassword: (val: { token?: string; user: any; customerObj: Customer } | null) => void;
  setLoading: (val: boolean) => void;
  setErrorMessage: (val: string) => void;
  setSuccessMessage: (val: string) => void;
  onSuccessLoginOrRegister: (customer: Customer) => void;
}

function writeCheckoutCustomerSession(token: string | undefined, customerObj: Customer) {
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
    if (token) {
      sessionStorage.setItem('customerToken', token);
    }
    sessionStorage.setItem('logged_customer', JSON.stringify(customerObj));
    sessionStorage.setItem('last_active_timestamp', String(Date.now()));
  } catch {}
}

export function useCheckoutAuthActions({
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
}: UseCheckoutAuthActionsParams) {
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMessage('Please enter your email/phone and password.');
      return;
    }

    setLoading(true);
    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/customer/login', {
        method: 'POST',
        body: JSON.stringify({
          email: loginIdentifier.trim(),
          password: loginPassword
        })
      });

      if (ok && data?.success && (data?.token || data?.user)) {
        try { sessionStorage.removeItem('customerToken'); } catch {}

        const existingCust = (db.customers || []).find(
          c => c.email.toLowerCase() === (data.user?.email || loginIdentifier).toLowerCase()
        );

        const customerObj: Customer = existingCust || {
          id: data.user?.id || generateCustomerId(),
          name: data.user?.name || registeredMatch?.existingName || 'Customer',
          email: data.user?.email || loginIdentifier.trim(),
          phone: registeredMatch?.phone || custPhone,
          whatsappNumber: (existingCust as any)?.whatsappNumber || registeredMatch?.phone || custPhone,
          address: registeredMatch?.address,
          totalSpent: 0,
          createdAt: new Date().toISOString()
        };

        if (data.user?.role !== 'Customer') {
          setErrorMessage('Access Restricted: Administrative accounts cannot sign in through Customer Checkout. Please use the appropriate Admin Console.');
          return;
        }

        if (data.user?.mustChangePassword) {
          try {
            if (data.token) sessionStorage.setItem('customerToken', data.token);
            sessionStorage.setItem('last_active_timestamp', String(Date.now()));
          } catch {}
          setPendingChangePassword({ token: data.token, user: data.user, customerObj });
          return;
        }

        writeCheckoutCustomerSession(data.token, customerObj);
        setSuccessMessage('Login successful! Proceeding to confirm your order...');
        setTimeout(() => {
          onSuccessLoginOrRegister(customerObj);
        }, 600);
      } else {
        setErrorMessage(errorMessage || data?.error || 'Invalid credentials. Please verify your password and try again.');
      }
    } catch (err: any) {
      setErrorMessage(formatAuthError(err, 'Could not connect to authentication service. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChangeComplete = (newToken?: string) => {
    if (!pendingChangePassword) return;
    const { user, customerObj, token } = pendingChangePassword;
    const finalToken = newToken || token;
    if (user?.role !== 'Customer') {
      setPendingChangePassword(null);
      setErrorMessage('Access Restricted: Only Customer accounts may complete customer checkout authentication.');
      return;
    }
    writeCheckoutCustomerSession(finalToken, customerObj);
    setPendingChangePassword(null);
    setSuccessMessage('Password updated! Proceeding to confirm your order...');
    setTimeout(() => {
      onSuccessLoginOrRegister(customerObj);
    }, 500);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const effFirstName = (regFirstName || (regName ? regName.split(' ')[0] : '')).trim();
    const effSurname = (regSurname || (regName && regName.includes(' ') ? regName.split(' ').slice(1).join(' ') : '')).trim();

    const fNameValidation = validateCustomerName(effFirstName, 'First Name');
    if (!fNameValidation.isValid) {
      setErrorMessage(fNameValidation.error || 'Please enter a valid First Name.');
      return;
    }

    const sNameValidation = validateCustomerName(effSurname, 'Surname');
    if (!sNameValidation.isValid) {
      setErrorMessage(sNameValidation.error || 'Please enter a valid Surname.');
      return;
    }

    const emailValidation = validateCustomerEmail(regEmail.trim());
    if (!emailValidation.isValid) {
      setErrorMessage(emailValidation.error || 'Please enter a valid email address.');
      return;
    }

    const phoneValidation = validateCustomerPhone(regPhone.trim(), 'Mobile');
    if (!phoneValidation.isValid) {
      setErrorMessage(phoneValidation.error || 'Please enter a valid 10-digit mobile number.');
      return;
    }

    const effectiveWa = isWhatsappSameAsMobile ? regPhone.trim() : regWhatsapp.trim();
    if (!isWhatsappSameAsMobile && effectiveWa) {
      const waValidation = validateCustomerPhone(effectiveWa, 'WhatsApp');
      if (!waValidation.isValid) {
        setErrorMessage(waValidation.error || 'Please enter a valid WhatsApp number.');
        return;
      }
    }

    if (!passChecks.length) {
      setErrorMessage('Password must be at least 8 characters in length.');
      return;
    }
    if (!passChecks.upper) {
      setErrorMessage('Password must include at least one capital letter (A-Z).');
      return;
    }
    if (!passChecks.lower) {
      setErrorMessage('Password must include at least one simple letter (a-z).');
      return;
    }
    if (!passChecks.number) {
      setErrorMessage('Password must include at least one number (0-9).');
      return;
    }
    if (!passChecks.symbol) {
      setErrorMessage('Password must include at least one special symbol (e.g. !@#$%^&*).');
      return;
    }
    const clientWeakness = checkClientPasswordWeakness(regPassword, {
      email: regEmail.trim(),
      name: `${effFirstName} ${effSurname}`.trim()
    });
    if (clientWeakness) {
      setErrorMessage(clientWeakness);
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    const cleanFullName = `${fNameValidation.normalized || effFirstName} ${sNameValidation.normalized || effSurname}`.trim();
    const cleanEmail = emailValidation.normalized || regEmail.trim().toLowerCase();

    setLoading(true);
    try {
      const { ok, status, data, errorMessage } = await authFetchJson('/api/v1/auth/customer/register', {
        method: 'POST',
        body: JSON.stringify({
          name: cleanFullName,
          firstName: fNameValidation.normalized || effFirstName,
          surname: sNameValidation.normalized || effSurname,
          email: cleanEmail,
          phone: regPhone.trim(),
          whatsappNumber: effectiveWa,
          password: regPassword
        })
      });

      if (ok && data?.success && (data?.token || data?.user)) {
        try { sessionStorage.removeItem('customerToken'); } catch {}

        const newCustomer: Customer = {
          id: data.user?.id || generateUserId(),
          name: cleanFullName,
          firstName: fNameValidation.normalized || effFirstName,
          surname: sNameValidation.normalized || effSurname,
          email: cleanEmail,
          phone: regPhone.trim(),
          whatsappNumber: effectiveWa,
          totalSpent: 0,
          createdAt: new Date().toISOString()
        };

        writeCheckoutCustomerSession(data.token, newCustomer);
        setSuccessMessage('Account created successfully! Proceeding to confirm your order...');
        setTimeout(() => {
          onSuccessLoginOrRegister(newCustomer);
        }, 600);
      } else {
        setErrorMessage(errorMessage || data?.error || `Registration failed (${status || 'Server Error'}).`);
      }
    } catch (err: any) {
      setErrorMessage(formatAuthError(err, 'Could not connect to registration service. Please check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  };

  return {
    handleLoginSubmit,
    handlePasswordChangeComplete,
    handleRegisterSubmit
  };
}
