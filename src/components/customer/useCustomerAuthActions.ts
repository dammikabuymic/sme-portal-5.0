import React from 'react';
import { Customer, StoreDatabase } from '../../types';
import {
  validateCustomerName,
  validateCustomerEmail,
  validateCustomerPhone
} from '../../utils/dataValidation';
import { generateUserId } from '../../utils/idGenerator';
import { authFetchJson, formatAuthError } from '../../utils/authFetch';
import { checkClientPasswordWeakness } from './components/PasswordStrengthIndicator';
import {
  extractCustomerStructuredAddress,
  extractNormalizedPhone
} from '../../utils/customerFormatters';

interface UseCustomerAuthActionsParams {
  db: StoreDatabase;
  onSaveDb: (db: StoreDatabase) => void;
  onLoginCustomer: (customer: Customer) => void;
  loginInput: string;
  loginPassword: string;
  setLoginError: (val: string) => void;
  setIsRegisterMode: (val: boolean) => void;
  regFirstName: string;
  regSurname: string;
  regName: string;
  regEmail: string;
  regPassword: string;
  regConfirmPassword: string;
  regPhone: string;
  regWhatsapp: string;
  isWhatsappSameAsMobile: boolean;
  setPendingCustomerChangePassword: (val: { token: string; user: any } | null) => void;
  setProfileFirstName: (val: string) => void;
  setProfileSurname: (val: string) => void;
  setProfilePhone: (val: string) => void;
  setProfileAddress: (val: string) => void;
}

function syncCustomerSessionStorage(token?: string, clearCustomerTokenFirst = false) {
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
    if (clearCustomerTokenFirst) {
      sessionStorage.removeItem('customerToken');
    }
    if (token) {
      sessionStorage.setItem('customerToken', token);
    }
    sessionStorage.setItem('last_active_timestamp', String(Date.now()));
  } catch {}
}

function buildCustomerFromUser(user: any, existingCust?: Customer): Customer {
  const cleanPhone = extractNormalizedPhone(user.phone || existingCust?.phone || '');
  const structuredAddr = extractCustomerStructuredAddress({
    address: user.address || existingCust?.address || '',
    addrHomeNo: user.addrHomeNo || existingCust?.addrHomeNo || '',
    addrStreet: user.addrStreet || existingCust?.addrStreet || '',
    addrLine1: user.addrLine1 || existingCust?.addrLine1 || '',
    addrLine2: user.addrLine2 || existingCust?.addrLine2 || '',
    postalCode: user.postalCode || existingCust?.postalCode || ''
  });

  return {
    ...(existingCust || {}),
    id: user.id || existingCust?.id,
    name: user.name || existingCust?.name || '',
    firstName: user.firstName || existingCust?.firstName || '',
    surname: user.surname || existingCust?.surname || '',
    email: user.email,
    phone: cleanPhone,
    address: structuredAddr.displayAddress,
    addrHomeNo: structuredAddr.homeNo,
    addrStreet: structuredAddr.street,
    addrLine1: structuredAddr.line1,
    addrLine2: structuredAddr.line2,
    postalCode: structuredAddr.postalCode,
    mobileLocked: user.mobileLocked ?? existingCust?.mobileLocked ?? Boolean(cleanPhone),
    mobileChangeStatus: user.mobileChangeStatus || existingCust?.mobileChangeStatus || 'none',
    requestedPhone: user.requestedPhone || existingCust?.requestedPhone,
    totalSpent: existingCust?.totalSpent || 0,
    createdAt: existingCust?.createdAt || new Date().toISOString()
  };
}

export function useCustomerAuthActions({
  db,
  onSaveDb,
  onLoginCustomer,
  loginInput,
  loginPassword,
  setLoginError,
  setIsRegisterMode,
  regFirstName,
  regSurname,
  regName,
  regEmail,
  regPassword,
  regConfirmPassword,
  regPhone,
  regWhatsapp,
  isWhatsappSameAsMobile,
  setPendingCustomerChangePassword,
  setProfileFirstName,
  setProfileSurname,
  setProfilePhone,
  setProfileAddress
}: UseCustomerAuthActionsParams) {
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginInput.trim() || !loginPassword) {
      setLoginError('Email and password are required.');
      return;
    }

    try {
      const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/customer/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginInput.trim(), password: loginPassword })
      });

      if (ok && data?.success && (data?.token || data?.user)) {
        if (data.user?.role !== 'Customer') {
          setLoginError('Access Restricted: This login form is exclusively for Customer accounts. Admin accounts must sign in via the Admin Console.');
          return;
        }

        if (data.user?.mustChangePassword) {
          try {
            if (data.token) sessionStorage.setItem('customerToken', data.token);
            sessionStorage.setItem('last_active_timestamp', String(Date.now()));
          } catch {}
          setPendingCustomerChangePassword({ token: data.token, user: data.user });
          return;
        }

        syncCustomerSessionStorage(data.token, true);
        const existingCust = (db.customers || []).find(
          c => c.email.toLowerCase() === data.user.email.toLowerCase()
        );
        const cust = buildCustomerFromUser(data.user, existingCust);
        onLoginCustomer(cust);
        setProfilePhone(cust.phone || '');
        setProfileAddress(cust.address || '');
      } else {
        setLoginError(errorMessage || data?.error || 'Invalid credentials or authentication failed.');
      }
    } catch (err: any) {
      setLoginError(formatAuthError(err, 'Could not connect to authentication service. Please check your internet connection.'));
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const effFirstName = (regFirstName || (regName ? regName.split(' ')[0] : '')).trim();
    const effSurname = (regSurname || (regName && regName.includes(' ') ? regName.split(' ').slice(1).join(' ') : '')).trim();

    const fNameVal = validateCustomerName(effFirstName, 'First Name');
    if (!fNameVal.isValid) {
      setLoginError(fNameVal.error || 'Please enter a valid First Name.');
      return;
    }

    const sNameVal = validateCustomerName(effSurname, 'Surname');
    if (!sNameVal.isValid) {
      setLoginError(sNameVal.error || 'Please enter a valid Surname.');
      return;
    }

    const emailVal = validateCustomerEmail(regEmail.trim());
    if (!emailVal.isValid) {
      setLoginError(emailVal.error || 'Please provide a valid, active email address.');
      return;
    }

    const phoneVal = validateCustomerPhone(regPhone.trim(), 'Mobile');
    if (!phoneVal.isValid) {
      setLoginError(phoneVal.error || 'Please provide a valid 10-digit mobile phone number.');
      return;
    }

    const effectiveWhatsapp = isWhatsappSameAsMobile ? regPhone.trim() : regWhatsapp.trim();
    if (!isWhatsappSameAsMobile && effectiveWhatsapp) {
      const waVal = validateCustomerPhone(effectiveWhatsapp, 'WhatsApp');
      if (!waVal.isValid) {
        setLoginError(waVal.error || 'Please provide a valid WhatsApp number.');
        return;
      }
    }

    if (!regPassword) {
      setLoginError('Password is required.');
      return;
    }

    const hasUpper = /[A-Z]/.test(regPassword);
    const hasLower = /[a-z]/.test(regPassword);
    const hasNumber = /[0-9]/.test(regPassword);
    const hasSymbol = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`#]/.test(regPassword);

    if (regPassword.length < 8) {
      setLoginError('Password must be at least 8 characters in length.');
      return;
    }
    if (!hasUpper || !hasLower || !hasNumber || !hasSymbol) {
      setLoginError('Password must include a combination of capital letters (A-Z), simple letters (a-z), numbers (0-9), and at least one special symbol (!@#$%^&*).');
      return;
    }

    const clientWeakness = checkClientPasswordWeakness(regPassword, {
      email: regEmail.trim(),
      name: `${effFirstName} ${effSurname}`.trim()
    });
    if (clientWeakness) {
      setLoginError(clientWeakness);
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setLoginError('Passwords do not match. Please verify your confirmation password.');
      return;
    }

    const cleanFullName = `${fNameVal.normalized || effFirstName} ${sNameVal.normalized || effSurname}`.trim();
    const cleanEmail = emailVal.normalized || regEmail.trim().toLowerCase();

    try {
      const { ok, status, data, errorMessage } = await authFetchJson('/api/v1/auth/customer/register', {
        method: 'POST',
        body: JSON.stringify({
          email: cleanEmail,
          password: regPassword,
          confirmPassword: regConfirmPassword,
          name: cleanFullName,
          firstName: fNameVal.normalized || effFirstName,
          surname: sNameVal.normalized || effSurname,
          phone: regPhone.trim(),
          whatsappNumber: effectiveWhatsapp
        })
      });

      if (ok && data?.success && (data?.token || data?.user)) {
        syncCustomerSessionStorage(data.token, true);
        const newCust: Customer = {
          id: data.user?.id || generateUserId(),
          name: cleanFullName,
          firstName: fNameVal.normalized || effFirstName,
          surname: sNameVal.normalized || effSurname,
          email: cleanEmail,
          phone: regPhone.trim(),
          whatsappNumber: effectiveWhatsapp,
          totalSpent: 0,
          createdAt: new Date().toISOString()
        };

        onSaveDb({ ...db, customers: [...(db.customers || []), newCust] });
        onLoginCustomer(newCust);
        setProfileFirstName(newCust.firstName || '');
        setProfileSurname(newCust.surname || '');
        setProfilePhone(newCust.phone || '');
        setProfileAddress(newCust.address || '');
        setIsRegisterMode(false);
      } else {
        setLoginError(errorMessage || data?.error || `Registration failed (${status || 'Network Error'}).`);
      }
    } catch (err: any) {
      setLoginError(formatAuthError(err, 'Could not connect to registration service. Please check your internet connection.'));
    }
  };

  const handleGoogleSignIn = async () => {
    setLoginError('');
    const googleClientId = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';
    if (!googleClientId) {
      setLoginError('Google OAuth is not configured: VITE_GOOGLE_CLIENT_ID credentials are required in the environment. Please use Customer Email and Password.');
      return;
    }

    try {
      if (typeof window !== 'undefined' && (window as any).google?.accounts?.id) {
        (window as any).google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response: any) => {
            try {
              if (!response?.credential) {
                setLoginError('Google credential was not returned.');
                return;
              }
              const { ok, data, errorMessage } = await authFetchJson('/api/v1/auth/customer/google', {
                method: 'POST',
                body: JSON.stringify({ idToken: response.credential })
              });
              if (ok && data?.success && data.user) {
                if (data.user.role !== 'Customer') {
                  setLoginError('Access Restricted: Only Customer accounts may use Customer Google Sign-In.');
                  return;
                }
                if (data.user.mustChangePassword) {
                  syncCustomerSessionStorage(data.token, false);
                  setPendingCustomerChangePassword({ token: data.token || '', user: data.user });
                  return;
                }
                syncCustomerSessionStorage(data.token, false);
                const existingCust = (db.customers || []).find(
                  c => c.email.toLowerCase() === data.user.email.toLowerCase()
                );
                const cust = buildCustomerFromUser(data.user, existingCust);
                onLoginCustomer(cust);
                setProfilePhone(cust.phone || '');
                setProfileAddress(cust.address || '');
              } else {
                setLoginError(errorMessage || data?.error || 'Google authentication failed on server.');
              }
            } catch (err: any) {
              setLoginError(formatAuthError(err, 'Could not connect to Google authentication server.'));
            }
          }
        });
        (window as any).google.accounts.id.prompt();
      } else {
        setLoginError('Google Identity Services SDK is loading. Please retry in a moment.');
      }
    } catch (err: any) {
      setLoginError(`Google Sign-In initialization error: ${err.message || 'Failed'}`);
    }
  };

  return {
    handleLoginSubmit,
    handleRegisterSubmit,
    handleGoogleSignIn
  };
}
