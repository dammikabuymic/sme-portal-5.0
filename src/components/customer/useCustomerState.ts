import { useState, useEffect } from 'react';
import { CustomerDashboardProps } from './types';
import { Customer, Order } from '../../types';
import { formatPlaintextSmsOrder } from '../../utils/lowBandwidthHelper';
import { 
  validateCustomerName, 
  validateCustomerPhone 
} from '../../utils/dataValidation';
import { CustomerService } from '../../services/customerService';
import { useCustomerAuthActions } from './useCustomerAuthActions';
import {
  extractCustomerStructuredAddress,
  extractNormalizedPhone
} from '../../utils/customerFormatters';

export function useCustomerState({
  db,
  onSaveDb,
  loggedCustomer,
  onLoginCustomer
}: CustomerDashboardProps) {
  const [loginInput, setLoginInput] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Granular customer registration fields
  const [regFirstName, setRegFirstName] = useState('');
  const [regSurname, setRegSurname] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');
  const [isWhatsappSameAsMobile, setIsWhatsappSameAsMobile] = useState(true);
  const [regAddress, setRegAddress] = useState('');

  const [pendingCustomerChangePassword, setPendingCustomerChangePassword] = useState<{
    token: string;
    user: any;
  } | null>(null);

  // Granular profile editing fields (consistent with Shopping Cart Step 1 & DB columns)
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const initialFirstName = loggedCustomer?.firstName || (loggedCustomer?.name ? loggedCustomer.name.split(' ')[0] : '');
  const initialSurname = loggedCustomer?.surname || (loggedCustomer?.name && loggedCustomer.name.includes(' ') ? loggedCustomer.name.split(' ').slice(1).join(' ') : '');
  const initialStructuredAddr = extractCustomerStructuredAddress(loggedCustomer || undefined);
  const [profileFirstName, setProfileFirstName] = useState(initialFirstName);
  const [profileSurname, setProfileSurname] = useState(initialSurname);
  const [profilePhone, setProfilePhone] = useState(extractNormalizedPhone(loggedCustomer?.phone));
  const [profileAddress, setProfileAddress] = useState(initialStructuredAddr.displayAddress);
  const [profileAddrHomeNo, setProfileAddrHomeNo] = useState(initialStructuredAddr.homeNo);
  const [profileAddrStreet, setProfileAddrStreet] = useState(initialStructuredAddr.street);
  const [profileAddrLine1, setProfileAddrLine1] = useState(initialStructuredAddr.line1);
  const [profileAddrLine2, setProfileAddrLine2] = useState(initialStructuredAddr.line2);
  const [profilePostalCode, setProfilePostalCode] = useState(initialStructuredAddr.postalCode);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [requestedPhone, setRequestedPhone] = useState('');
  const [mobileChangeReason, setMobileChangeReason] = useState('');
  const [mobileReqError, setMobileReqError] = useState('');
  const [mobileReqSuccess, setMobileReqSuccess] = useState('');
  const [isSubmittingMobileReq, setIsSubmittingMobileReq] = useState(false);

  const [lookupOrderId, setLookupOrderId] = useState('');
  const [searchedOrder, setSearchedOrder] = useState<Order | null>(null);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    if (!loggedCustomer) return;
    const fn = loggedCustomer.firstName || (loggedCustomer.name ? loggedCustomer.name.split(' ')[0] : '');
    const sn = loggedCustomer.surname || (loggedCustomer.name && loggedCustomer.name.includes(' ') ? loggedCustomer.name.split(' ').slice(1).join(' ') : '');
    const addr = extractCustomerStructuredAddress(loggedCustomer);
    setProfileFirstName(fn);
    setProfileSurname(sn);
    setProfilePhone(extractNormalizedPhone(loggedCustomer.phone));
    setProfileAddress(addr.displayAddress);
    setProfileAddrHomeNo(addr.homeNo);
    setProfileAddrStreet(addr.street);
    setProfileAddrLine1(addr.line1);
    setProfileAddrLine2(addr.line2);
    setProfilePostalCode(addr.postalCode);
  }, [loggedCustomer]);

  useEffect(() => {
    if (!loggedCustomer?.email) return;
    CustomerService.fetchOwnProfile()
      .then((serverProf) => {
        if (!serverProf) return;
        const merged: Customer = { ...loggedCustomer, ...serverProf };
        const changed =
          merged.phone !== loggedCustomer.phone ||
          merged.firstName !== loggedCustomer.firstName ||
          merged.surname !== loggedCustomer.surname ||
          merged.addrHomeNo !== loggedCustomer.addrHomeNo ||
          merged.addrStreet !== loggedCustomer.addrStreet ||
          merged.addrLine1 !== loggedCustomer.addrLine1 ||
          merged.addrLine2 !== loggedCustomer.addrLine2 ||
          merged.postalCode !== loggedCustomer.postalCode ||
          merged.mobileLocked !== loggedCustomer.mobileLocked ||
          merged.mobileChangeStatus !== loggedCustomer.mobileChangeStatus ||
          merged.requestedPhone !== loggedCustomer.requestedPhone;
        if (changed) {
          onLoginCustomer(merged);
        }
      })
      .catch(() => {});
  }, [loggedCustomer?.email]);

  const handleShareSmsReceipt = (order: Order) => {
    const storeTitle = typeof db.config?.title === 'string' ? db.config.title : (db.config?.title?.en || 'Storefront');
    const msg = formatPlaintextSmsOrder(order, storeTitle);
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: `Order #${order.id} Receipt`, text: msg }).catch(() => {
        navigator.clipboard?.writeText?.(msg).catch(() => {});
      });
    } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
  };

  const { handleLoginSubmit, handleRegisterSubmit, handleGoogleSignIn } = useCustomerAuthActions({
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
  });

  const handleSaveProfile = async () => {
    if (!loggedCustomer) return;
    setProfileError('');
    setProfileSuccess('');

    const effFirstName = (profileFirstName || '').trim();
    const effSurname = (profileSurname || '').trim();
    const effPhone = (profilePhone || '').trim();
    const effHomeNo = (profileAddrHomeNo || '').trim();
    const effStreet = (profileAddrStreet || '').trim();
    const effLine1 = (profileAddrLine1 || '').trim();
    const effLine2 = (profileAddrLine2 || '').trim();
    const effPostal = (profilePostalCode || '').trim();

    const fVal = validateCustomerName(effFirstName, 'First Name');
    if (!fVal.isValid) {
      setProfileError(fVal.error || 'First Name is required.');
      return;
    }
    const sVal = validateCustomerName(effSurname, 'Surname');
    if (!sVal.isValid) {
      setProfileError(sVal.error || 'Surname is required.');
      return;
    }
    if (!effPhone) {
      setProfileError('Phone Number is required.');
      return;
    }
    const pVal = validateCustomerPhone(effPhone, 'Mobile');
    if (!pVal.isValid) {
      setProfileError(pVal.error || 'Invalid phone number.');
      return;
    }

    const existingPhone = extractNormalizedPhone(loggedCustomer.phone);
    const isPhoneLocked = Boolean(existingPhone) && loggedCustomer.mobileLocked !== false && loggedCustomer.mobileChangeStatus !== 'approved';
    if (isPhoneLocked && effPhone !== existingPhone) {
      setProfileError('Your registered mobile number is locked. Please submit a mobile change request for admin approval.');
      return;
    }

    if (!effHomeNo || !effStreet || !effLine1 || !effPostal) {
      setProfileError('Please complete Home No, Street Name, Address Line 1, and Postal Code.');
      return;
    }

    const updatedName = `${fVal.normalized || effFirstName} ${sVal.normalized || effSurname}`.trim();
    const combinedAddress = [
      effHomeNo,
      effStreet,
      effLine1,
      effLine2,
      effPostal ? `Postal Code: ${effPostal}` : ''
    ].filter(Boolean).join(', ');

    setIsSavingProfile(true);
    try {
      const savedServer = await CustomerService.updateOwnProfile({
        firstName: fVal.normalized || effFirstName,
        surname: sVal.normalized || effSurname,
        name: updatedName,
        phone: effPhone,
        addrHomeNo: effHomeNo,
        addrStreet: effStreet,
        addrLine1: effLine1,
        addrLine2: effLine2,
        postalCode: effPostal,
        address: combinedAddress
      });

      const mergedCustomer: Customer = {
        ...loggedCustomer,
        ...savedServer,
        name: updatedName,
        firstName: fVal.normalized || effFirstName,
        surname: sVal.normalized || effSurname,
        phone: savedServer?.phone ?? effPhone,
        addrHomeNo: effHomeNo,
        addrStreet: effStreet,
        addrLine1: effLine1,
        addrLine2: effLine2,
        postalCode: effPostal,
        address: combinedAddress
      };

      const existingIdx = (db.customers || []).findIndex(
        c => c.id === loggedCustomer.id || c.email.toLowerCase() === loggedCustomer.email.toLowerCase()
      );
      const updatedCusts = existingIdx >= 0
        ? (db.customers || []).map((c, idx) => idx === existingIdx ? { ...c, ...mergedCustomer } : c)
        : [mergedCustomer, ...(db.customers || [])];

      onSaveDb({ ...db, customers: updatedCusts });
      onLoginCustomer(mergedCustomer);
      setProfileAddress(combinedAddress);
      setIsEditingProfile(false);
      setProfileSuccess('Personal profile & address details saved and synced with checkout.');
    } catch (err: any) {
      setProfileError(err?.message || 'Unable to save profile details.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleRequestMobileChange = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!loggedCustomer) return;
    setMobileReqError('');
    setMobileReqSuccess('');

    const cleanReqPhone = requestedPhone.trim();
    const phoneVal = validateCustomerPhone(cleanReqPhone, 'Mobile');
    if (!phoneVal.isValid) {
      setMobileReqError(phoneVal.error || 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanReqPhone === extractNormalizedPhone(loggedCustomer.phone)) {
      setMobileReqError('New mobile number must differ from your current number.');
      return;
    }

    setIsSubmittingMobileReq(true);
    try {
      const updatedProfile = await CustomerService.requestMobileChange(
        cleanReqPhone,
        mobileChangeReason.trim() || 'Customer requested mobile number change'
      );
      const merged: Customer = {
        ...loggedCustomer,
        ...updatedProfile,
        mobileChangeStatus: 'pending',
        requestedPhone: cleanReqPhone,
        mobileChangeReason: mobileChangeReason.trim() || 'Customer requested mobile number change'
      };
      const updatedCusts = (db.customers || []).map(c =>
        (c.id === loggedCustomer.id || c.email.toLowerCase() === loggedCustomer.email.toLowerCase())
          ? { ...c, ...merged }
          : c
      );
      onSaveDb({ ...db, customers: updatedCusts });
      onLoginCustomer(merged);
      setRequestedPhone('');
      setMobileChangeReason('');
      setMobileReqSuccess('Mobile number change request sent to store administration for approval.');
    } catch (err: any) {
      setMobileReqError(err?.message || 'Failed to submit mobile number change request.');
    } finally {
      setIsSubmittingMobileReq(false);
    }
  };

  const handleLookupOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setSearchedOrder(null);
    if (!lookupOrderId.trim()) return;

    const query = lookupOrderId.trim().toUpperCase();
    const found = db.orders?.find(
      o => o.id.toUpperCase() === query || (o as any).orderNumber?.toUpperCase() === query
    );

    if (found) {
      setSearchedOrder(found);
    } else {
      setLookupError('No invoice found matching that reference number. Please check the digits and retry.');
    }
  };

  // Lookup & profile actions remain below

  return {
    loginInput,
    setLoginInput,
    loginPassword,
    setLoginPassword,
    loginError,
    isRegisterMode,
    setIsRegisterMode,
    regFirstName,
    setRegFirstName,
    regSurname,
    setRegSurname,
    regName,
    setRegName,
    regEmail,
    setRegEmail,
    regPassword,
    setRegPassword,
    regConfirmPassword,
    setRegConfirmPassword,
    regPhone,
    setRegPhone,
    regWhatsapp,
    setRegWhatsapp,
    isWhatsappSameAsMobile,
    setIsWhatsappSameAsMobile,
    regAddress,
    setRegAddress,
    pendingCustomerChangePassword,
    setPendingCustomerChangePassword,
    isEditingProfile,
    setIsEditingProfile,
    profileFirstName,
    setProfileFirstName,
    profileSurname,
    setProfileSurname,
    profilePhone,
    setProfilePhone,
    profileAddress,
    setProfileAddress,
    profileAddrHomeNo,
    setProfileAddrHomeNo,
    profileAddrStreet,
    setProfileAddrStreet,
    profileAddrLine1,
    setProfileAddrLine1,
    profileAddrLine2,
    setProfileAddrLine2,
    profilePostalCode,
    setProfilePostalCode,
    profileError,
    profileSuccess,
    isSavingProfile,
    requestedPhone,
    setRequestedPhone,
    mobileChangeReason,
    setMobileChangeReason,
    mobileReqError,
    mobileReqSuccess,
    isSubmittingMobileReq,
    handleRequestMobileChange,
    lookupOrderId,
    setLookupOrderId,
    searchedOrder,
    lookupError,
    handleShareSmsReceipt,
    handleLoginSubmit,
    handleGoogleSignIn,
    handleRegisterSubmit,
    handleSaveProfile,
    handleLookupOrder
  };
}
