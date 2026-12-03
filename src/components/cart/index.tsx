import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { StorefrontCartProps } from './types';
import { useCartState } from './useCartState';
import { CartItemList } from './components/CartItemList';
import { CartSummary } from './components/CartSummary';
import { CartDrawerHeader } from './components/CartDrawerHeader';
import { CheckoutStepDelivery } from './components/CheckoutStepDelivery';
import { CheckoutStepPayment } from './components/CheckoutStepPayment';
import { CheckoutStepConfirm } from './components/CheckoutStepConfirm';
import { CheckoutCustomerAuthModal } from './components/CheckoutCustomerAuthModal';
import { usePublicTranslation } from '../../utils/translations';
import { generateOrderId } from '../../utils/idGenerator';
import { getFulfillmentLabels } from '../../utils/industry/storefrontModeHelper';
import { populateCustomerCartFields, buildWhatsAppOrderLink } from './cartCheckoutHelpers';

export default function StorefrontCart(props: StorefrontCartProps) {
  const state = useCartState(props);
  const serviceLabels = getFulfillmentLabels(props.db?.config?.industry, state.shippingEnabled);
  const [referenceNo] = useState(() => generateOrderId());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string>('');
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);

  // Auto pre-populate granular checkout fields from logged-in customer profile
  useEffect(() => {
    if (props.loggedCustomer) {
      populateCustomerCartFields(props.loggedCustomer, props);
    }
  }, [props.loggedCustomer]);

  const { t: tPublic } = usePublicTranslation(undefined, props.renderLocal);
  const t = (key: string, fallback: string) => {
    return tPublic(key) || fallback;
  };

  const executeOrderPlacement = async (e: React.FormEvent, overrides?: any) => {
    setCheckoutError('');
    setIsPlacingOrder(true);
    try {
      await Promise.resolve(
        props.handlePlaceOrder(e, {
          promo: state.appliedPromo,
          referenceNo,
          reservationDate: state.reservationDate,
          reservationTimeSlot: state.reservationTimeSlot,
          reservationPartyOrScope: state.reservationPartyOrScope,
          reservationVenueLocation: state.reservationVenueLocation,
          ...overrides
        })
      );
    } catch (err: any) {
      setCheckoutError(err?.message || 'Unable to complete order & register bank slip. Please verify details and retry.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handlePlaceOrderClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPlacingOrder) return;
    if (!props.loggedCustomer) {
      setIsAuthModalOpen(true);
      return;
    }
    void executeOrderPlacement(e);
  };

  const handleAuthSuccess = (customer: any) => {
    setIsAuthModalOpen(false);
    if (props.onLoginCustomer) {
      props.onLoginCustomer(customer);
    }
    populateCustomerCartFields(customer, props);

    // Automatically complete and confirm the order immediately with newly authenticated customer
    const fakeEvt = { preventDefault: () => {} } as React.FormEvent;
    void executeOrderPlacement(fakeEvt, { authenticatedCustomer: customer });
  };

  const handleRedirectToDashboard = () => {
    setIsAuthModalOpen(false);
    props.onClose();
    if (props.setActivePage) {
      props.setActivePage('dashboard');
    }
  };

  const formatWhatsAppOrderLink = () => buildWhatsAppOrderLink(props, state.shippingEnabled, state.grandTotal);

  const handleHeaderBack = () => {
    if (!props.isCheckingOut) return;
    if (state.checkoutStep === 1) {
      props.setIsCheckingOut(false);
    } else if (state.checkoutStep === 2) {
      state.setCheckoutStep(1);
    } else if (state.checkoutStep === 3) {
      state.setCheckoutStep(2);
    }
  };

  // Close cart drawer on Escape key and prevent background body scroll
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = origOverflow;
    };
  }, [props.onClose]);

  const shippingSummary = [props.addrHomeNo, props.addrStreet, props.addrLine1, props.postalCode].filter(Boolean).join(', ') || props.custAddress;

  return (
    <>
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-heading"
        onClick={(e) => {
          if (e.target === e.currentTarget) props.onClose();
        }}
        className="fixed top-0 left-0 right-0 bottom-[calc(3.625rem+env(safe-area-inset-bottom,0px))] md:inset-0 z-[45] md:z-50 bg-slate-950/80 backdrop-blur-xs flex justify-end"
      >
        <div className="bg-white dark:bg-slate-900 w-full max-w-lg h-full shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        <CartDrawerHeader
          isCheckingOut={props.isCheckingOut}
          setIsCheckingOut={props.setIsCheckingOut}
          checkoutStep={state.checkoutStep}
          setCheckoutStep={state.setCheckoutStep}
          shippingEnabled={state.shippingEnabled}
          serviceLabels={serviceLabels}
          validateStep1={state.validateStep1}
          onHeaderBack={handleHeaderBack}
          onClose={props.onClose}
          t={t}
          stepOfTotalLabel={tPublic('step_of_total', { step: state.checkoutStep, total: 3 })}
        />

        {/* Scrollable Body */}
        <div className="flex-1 cart-scrollable-body p-4 sm:p-6 space-y-6">
          <CartItemList
            cart={props.cart}
            updateCartQuantity={props.updateCartQuantity}
            renderLocal={props.renderLocal}
          />

          {props.cart.length > 0 && (
            <>
              <CartSummary
                subtotal={state.subtotal}
                discountAmount={state.discountAmount}
                deliveryFee={state.deliveryFee}
                grandTotal={state.grandTotal}
                promoCodeInput={state.promoCodeInput}
                setPromoCodeInput={state.setPromoCodeInput}
                appliedPromo={state.appliedPromo}
                promoError={state.promoError}
                onApplyPromo={state.handleApplyPromo}
                fulfillmentType={props.fulfillmentType || 'delivery'}
                totalWeightKg={state.totalWeightKg}
                isShippingEnabled={state.shippingEnabled}
              />

              {!props.isCheckingOut ? (
                /* PHASE 1: SHOPPING CART ACTION CONTROLS */
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => props.setIsCheckingOut(true)}
                    className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition border-0 cursor-pointer flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <span>{t('proceed_to_checkout', 'Proceed to Checkout')} (LKR {state.grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })})</span>
                  </button>

                  <button
                    type="button"
                    onClick={props.onClose}
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition border-0 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:ring-2 focus-visible:ring-slate-400"
                  >
                    <span>{t('continue_shopping', 'Continue Shopping')}</span>
                  </button>

                  {/* Express 1-Click WhatsApp Order enabled directly for public users */}
                  <a
                    href={formatWhatsAppOrderLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl transition border border-emerald-200 flex items-center justify-center gap-2 text-decoration-none cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <span>💬 {state.shippingEnabled ? t('express_whatsapp_order', 'Express 1-Click WhatsApp Order') : 'Express 1-Click WhatsApp Reservation'}</span>
                  </a>
                </div>
              ) : (
                /* CHECKOUT WORKFLOW PHASES */
                <div className="pt-2 border-t border-slate-100">
                  {state.checkoutStep === 1 && (
                    <CheckoutStepDelivery
                      custName={props.custName}
                      setCustName={props.setCustName}
                      custFirstName={props.custFirstName}
                      setCustFirstName={props.setCustFirstName}
                      custSurname={props.custSurname}
                      setCustSurname={props.setCustSurname}
                      custEmail={props.custEmail}
                      setCustEmail={props.setCustEmail}
                      custPhone={props.custPhone}
                      setCustPhone={props.setCustPhone}
                      custAddress={props.custAddress}
                      setCustAddress={props.setCustAddress}
                      addrHomeNo={props.addrHomeNo}
                      setAddrHomeNo={props.setAddrHomeNo}
                      addrStreet={props.addrStreet}
                      setAddrStreet={props.setAddrStreet}
                      addrLine1={props.addrLine1}
                      setAddrLine1={props.setAddrLine1}
                      addrLine2={props.addrLine2}
                      setAddrLine2={props.setAddrLine2}
                      postalCode={props.postalCode}
                      setPostalCode={props.setPostalCode}
                      fulfillmentType={props.fulfillmentType || 'delivery'}
                      setFulfillmentType={props.setFulfillmentType || (() => {})}
                      deliverySpeed={state.deliverySpeed}
                      setDeliverySpeed={state.setDeliverySpeed}
                      onNext={() => state.setCheckoutStep(2)}
                      onBackToCart={() => props.setIsCheckingOut(false)}
                      onContinueShopping={props.onClose}
                      validationErrors={state.validationErrors}
                      onValidate={state.validateStep1}
                      loggedCustomer={props.loggedCustomer}
                      isShippingEnabled={state.shippingEnabled}
                      industryId={props.db?.config?.industry}
                      storeAddress={props.db?.config?.address}
                      reservationDate={state.reservationDate}
                      setReservationDate={state.setReservationDate}
                      reservationTimeSlot={state.reservationTimeSlot}
                      setReservationTimeSlot={state.setReservationTimeSlot}
                      reservationPartyOrScope={state.reservationPartyOrScope}
                      setReservationPartyOrScope={state.setReservationPartyOrScope}
                      reservationVenueLocation={state.reservationVenueLocation}
                      setReservationVenueLocation={state.setReservationVenueLocation}
                      orderNotes={props.orderNotes}
                      setOrderNotes={props.setOrderNotes}
                    />
                  )}

                  {state.checkoutStep === 2 && (
                    <CheckoutStepPayment
                      db={props.db}
                      grandTotal={state.grandTotal}
                      payMethod={props.payMethod}
                      setPayMethod={props.setPayMethod}
                      onNext={() => state.setCheckoutStep(3)}
                      onBack={() => state.setCheckoutStep(1)}
                      onBackToCart={() => props.setIsCheckingOut(false)}
                      onContinueShopping={props.onClose}
                      bankSlipUrl={props.bankSlipUrl}
                      onBankSlipUploaded={props.setBankSlipUrl}
                      bankSlipTiming={props.bankSlipTiming || 'now'}
                      setBankSlipTiming={props.setBankSlipTiming || (() => {})}
                      bankSlipDetails={props.bankSlipDetails}
                      setBankSlipDetails={props.setBankSlipDetails}
                      referenceNo={referenceNo}
                      isOnlineIpgUnlocked={false}
                      isAdminMode={props.isAdminMode}
                      billingSameAsShipping={state.billingSameAsShipping}
                      setBillingSameAsShipping={state.setBillingSameAsShipping}
                      billingName={state.billingName}
                      setBillingName={state.setBillingName}
                      billingAddress={state.billingAddress}
                      setBillingAddress={state.setBillingAddress}
                      shippingAddressSummary={shippingSummary}
                      isShippingEnabled={state.shippingEnabled}
                      industryId={props.db?.config?.industry}
                      clientDisplayName={props.custName || [props.custFirstName, props.custSurname].filter(Boolean).join(' ')}
                      clientPhone={props.custPhone}
                      clientEmail={props.custEmail}
                    />
                  )}

                  {checkoutError && (
                    <div
                      role="alert"
                      data-testid="checkout-error-banner"
                      className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-start justify-between gap-2"
                    >
                      <span>{checkoutError}</span>
                      <button
                        type="button"
                        onClick={() => setCheckoutError('')}
                        aria-label="Dismiss error"
                        className="text-rose-500 hover:text-rose-700 border-0 bg-transparent p-0.5 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {state.checkoutStep === 3 && (
                    <CheckoutStepConfirm
                      custName={props.custName}
                      custFirstName={props.custFirstName}
                      custSurname={props.custSurname}
                      custPhone={props.custPhone}
                      custEmail={props.custEmail}
                      custAddress={props.custAddress}
                      addrHomeNo={props.addrHomeNo}
                      addrStreet={props.addrStreet}
                      addrLine1={props.addrLine1}
                      addrLine2={props.addrLine2}
                      postalCode={props.postalCode}
                      payMethod={props.payMethod}
                      bankSlipTiming={props.bankSlipTiming || 'now'}
                      bankSlipUrl={props.bankSlipUrl}
                      bankSlipDetails={props.bankSlipDetails}
                      referenceNo={referenceNo}
                      fulfillmentType={props.fulfillmentType || 'delivery'}
                      deliverySpeed={state.deliverySpeed}
                      billingSameAsShipping={state.billingSameAsShipping}
                      billingName={state.billingName}
                      billingAddress={state.billingAddress}
                      cart={props.cart}
                      grandTotal={state.grandTotal}
                      totalWeightKg={state.totalWeightKg}
                      deliveryFee={state.deliveryFee}
                      orderNotes={props.orderNotes}
                      setOrderNotes={props.setOrderNotes}
                      onPlaceOrder={handlePlaceOrderClick}
                      onBack={() => state.setCheckoutStep(2)}
                      onBackToCart={() => props.setIsCheckingOut(false)}
                      onContinueShopping={props.onClose}
                      renderLocal={props.renderLocal}
                      loggedCustomer={props.loggedCustomer}
                      isShippingEnabled={state.shippingEnabled}
                      industryId={props.db?.config?.industry}
                      reservationDate={state.reservationDate}
                      reservationTimeSlot={state.reservationTimeSlot}
                      reservationPartyOrScope={state.reservationPartyOrScope}
                      reservationVenueLocation={state.reservationVenueLocation}
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>
        </div>
      </div>

      <CheckoutCustomerAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        custName={props.custName}
        custFirstName={props.custFirstName}
        custSurname={props.custSurname}
        custEmail={props.custEmail}
        custPhone={props.custPhone}
        custAddress={props.custAddress}
        db={props.db}
        onSuccessLoginOrRegister={handleAuthSuccess}
        onRedirectToDashboard={props.setActivePage ? handleRedirectToDashboard : undefined}
      />
    </>
  );
}
