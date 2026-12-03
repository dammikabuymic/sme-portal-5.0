import React, { useRef } from 'react';
import { OrderItem, ProductVariant, Order, Customer } from '../../types';
import { AppState } from './useAppState';
import { OrderService } from '../../services/orderService';
import { CustomerService } from '../../services/customerService';
import { generateOrderId, generateCustomerId, generateRawUuid } from '../../utils/idGenerator';
import { uploadImageToCloudinary } from '../../utils/cloudinaryUploadHelper';
import { registerBankSlipApi } from '../../services/bankSlipClientService';
import { isShippingLogisticsEnabled, getIndustryServiceMode, getServiceFulfillmentLabels, isProductPricesVisible } from '../../utils/industry/storefrontModeHelper';

export function useAppCart(state: AppState) {
  const pendingOrderIdRef = useRef<string | null>(null);

  const handleAddToCart = (product: any, quantity: number = 1, variant?: ProductVariant) => {
    if (!isProductPricesVisible(state.db?.config)) {
      state.setInquiryProduct(product);
      return;
    }
    const itemPrice = variant?.price !== undefined
      ? Number(variant.price)
      : Number(product.discountPrice !== undefined ? product.discountPrice : product.price);
    const itemImage = variant?.image || product.image || (product.images && product.images[0]) || '';
    const variantSku = variant?.sku;

    state.setCart((prev: OrderItem[]) => {
      const existingIndex = prev.findIndex(
        (item: OrderItem) => item.productId === product.id &&
          (variantSku ? (item.selectedVariantSku === variantSku || item.variantSku === variantSku) : (!item.selectedVariantSku && !item.variantSku))
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: itemPrice,
          unitPrice: itemPrice,
          quantity,
          image: itemImage,
          imageUrl: itemImage,
          sku: variant ? variant.sku : product.sku,
          variantSku: variant?.sku,
          selectedVariantSku: variant?.sku,
          selectedVariantName: variant?.name
        }
      ];
    });

    state.setLastAddedItem({
      id: `${product.id}-${variant?.sku || 'default'}-${generateRawUuid().split('-')[0]}`,
      productId: product.id,
      name: product.name,
      price: itemPrice,
      quantity,
      image: itemImage,
      variantName: variant?.name,
      addedAt: Date.now()
    });
  };

  const updateCartQuantity = (id: string, delta: number, variantSku?: string) => {
    state.setCart((prev: OrderItem[]) => {
      return prev
        .map((item: OrderItem) => {
          const match = item.productId === id &&
            (!variantSku || item.selectedVariantSku === variantSku || item.variantSku === variantSku);
          if (match) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as OrderItem[];
    });

    state.setLastAddedItem((prev) => {
      if (!prev || prev.productId !== id) return prev;
      const newQty = prev.quantity + delta;
      if (newQty <= 0) return null;
      return {
        ...prev,
        quantity: newQty,
        addedAt: Date.now()
      };
    });
  };

  const handlePlaceOrder = async (e: React.FormEvent, customDetails?: any) => {
    e?.preventDefault();
    if (state.cart.length === 0) return;

    const activeCustomer = customDetails?.authenticatedCustomer || state.loggedCustomer;

    const shippingEnabled = isShippingLogisticsEnabled(state.db?.config);
    const serviceMode = getIndustryServiceMode(state.db?.config?.industry);
    const serviceLabels = getServiceFulfillmentLabels(state.db?.config?.industry);
    const effectiveFulfillmentType = !shippingEnabled
      ? (serviceMode === 'retail' ? 'pickup' : serviceMode)
      : (state.fulfillmentType || 'delivery');

    const chosenVenueFormat = !shippingEnabled
      ? ((state.fulfillmentType === serviceLabels.secondaryFulfillmentValue)
          ? serviceLabels.secondaryOptionLabel
          : serviceLabels.primaryOptionLabel)
      : '';
    const customVenueAddress = (customDetails?.reservationVenueLocation || '').trim();
    const reservationScheduleParts = !shippingEnabled
      ? [
          chosenVenueFormat ? `Format: ${chosenVenueFormat}` : '',
          customVenueAddress ? `Venue/Site: ${customVenueAddress}` : '',
          customDetails?.reservationDate ? `Preferred Date: ${customDetails.reservationDate}` : '',
          customDetails?.reservationTimeSlot ? `Time Window: ${customDetails.reservationTimeSlot}` : '',
          customDetails?.reservationPartyOrScope ? `Scope/Guests: ${customDetails.reservationPartyOrScope}` : ''
        ].filter(Boolean)
      : [];
    const combinedNotes = [
      reservationScheduleParts.length > 0 ? `[RESERVATION DETAILS] ${reservationScheduleParts.join(' | ')}` : '',
      (state.orderNotes || '').trim()
    ].filter(Boolean).join('\n');
    const resolvedServiceAddress = !shippingEnabled
      ? (customVenueAddress || (state.fulfillmentType === serviceLabels.primaryFulfillmentValue && state.db?.config?.address
          ? `${chosenVenueFormat} (${state.db.config.address})`
          : chosenVenueFormat || 'Service / Facility Arrangement'))
      : (state.custAddress || 'Store Pickup');

    const subtotal = state.cart.reduce((s: number, i: OrderItem) => s + ((i.unitPrice || i.price || 0) * i.quantity), 0);
    let deliveryFee = 0;
    if (shippingEnabled && state.fulfillmentType !== 'pickup') {
      const totalWeightKg = state.cart.reduce((w: number, i: OrderItem) => {
        const prod = (state.db?.products || []).find((p: any) => p.id === i.productId);
        const itemWeight = prod?.weight || 0.25;
        return w + (itemWeight * i.quantity);
      }, 0);
      const baseFee = 350;
      const additionalKg = Math.max(0, Math.ceil(totalWeightKg - 1));
      deliveryFee = baseFee + (additionalKg * 100);
    }
    const discount = customDetails?.promo ? (subtotal * customDetails.promo.discountPercent) / 100 : 0;
    const grandTotal = Math.max(0, subtotal - discount) + deliveryFee;

    const phone = (state.custPhone || activeCustomer?.phone || '').trim();
    const email = (state.custEmail || activeCustomer?.email || '').trim().toLowerCase();

    const existingCustomers = (state.db?.customers || []) as Customer[];
    const matchedCustomer = existingCustomers.find(
      (c: Customer) =>
        (c.phone && c.phone.replace(/[^0-9]/g, '') === phone.replace(/[^0-9]/g, '')) ||
        (c.email && c.email.toLowerCase() === email)
    );

    const isBlacklisted = matchedCustomer?.isBlacklisted || false;

    const pastOrders = ((state.db?.orders || []) as Order[]).filter(
      (o: Order) =>
        (o.customerPhone && o.customerPhone.replace(/[^0-9]/g, '') === phone.replace(/[^0-9]/g, '')) ||
        (o.customerEmail && o.customerEmail.toLowerCase() === email)
    );
    const cancellations = pastOrders.filter((o: Order) => o.status === 'cancelled').length;
    const totalPast = pastOrders.length;
    const cancelRate = totalPast > 0 ? (cancellations / totalPast) * 100 : 0;

    let calculatedRisk = isBlacklisted ? 100 : 0;
    if (cancelRate > 30) calculatedRisk += 35;
    if (state.payMethod === 'cod' && grandTotal > 25000) calculatedRisk += 25;
    calculatedRisk = Math.min(100, calculatedRisk);

    const finalPaymentMethod = customDetails?.paymentMethod || state.payMethod || 'cod';
    const stableOrderId = pendingOrderIdRef.current || customDetails?.referenceNo || generateOrderId();
    pendingOrderIdRef.current = stableOrderId;

    const hasPendingLocalDataUri = Boolean(state.bankSlipUrl && state.bankSlipUrl.startsWith('data:'));

    const newOrder: Order = {
      id: stableOrderId,
      userId: activeCustomer?.id,
      createdAt: new Date().toISOString(),
      customerName: state.custName || activeCustomer?.name || 'Valued Customer',
      customerFirstName: state.custFirstName || state.custName.split(' ')[0] || '',
      customerSurname: state.custSurname || state.custName.split(' ').slice(1).join(' ') || '',
      customerEmail: email,
      customerPhone: phone,
      shippingAddress: resolvedServiceAddress,
      addrHomeNo: state.addrHomeNo || '',
      addrStreet: state.addrStreet || '',
      addrLine1: state.addrLine1 || '',
      addrLine2: state.addrLine2 || '',
      postalCode: state.postalCode || '',
      district: state.selectedDistrictId || 'Colombo',
      items: state.cart,
      total: grandTotal,
      shippingFee: deliveryFee,
      fulfillmentType: effectiveFulfillmentType,
      paymentMethod: finalPaymentMethod,
      status: isBlacklisted ? 'cancelled' : 'pending',
      payment_status: finalPaymentMethod === 'cod'
        ? 'pending'
        : finalPaymentMethod === 'bank_transfer'
          ? (state.bankSlipTiming === 'now' && state.bankSlipUrl && !hasPendingLocalDataUri ? 'SLIP_SUBMITTED' : 'pending')
          : finalPaymentMethod === 'call_to_order'
            ? 'pending'
            : 'verified',
      // Never persist raw data: URI directly into bank_slips / orders if queued for post-auth Cloudinary upload
      bankSlipUrl: (finalPaymentMethod === 'bank_transfer' && !hasPendingLocalDataUri)
        ? (state.bankSlipUrl || undefined)
        : undefined,
      bankSlipTiming: finalPaymentMethod === 'bank_transfer' ? state.bankSlipTiming : undefined,
      bankSlipUploadedAt: (finalPaymentMethod === 'bank_transfer' && state.bankSlipUrl && !hasPendingLocalDataUri)
        ? new Date().toISOString()
        : undefined,
      bankSlipDetails: (finalPaymentMethod === 'bank_transfer' && state.bankSlipDetails)
        ? state.bankSlipDetails
        : undefined,
      fulfillment_status: isBlacklisted ? 'cancelled' : (calculatedRisk > 50 ? 'hold' : 'pending'),
      riskScore: calculatedRisk,
      isBlacklisted: isBlacklisted,
      notes: isBlacklisted
        ? '[FRAUD PREVENTED] Automated rejection due to blacklist flag.'
        : (calculatedRisk > 50 ? `[HIGH RISK ALERT: Risk Score ${calculatedRisk}/100] ${combinedNotes}` : combinedNotes)
    };

    // 1. Authoritative API Order Creation (reuse existing order on retry)
    let savedOrder: Order = newOrder;
    try {
      const existingOnServer = await OrderService.fetchOrderById(stableOrderId).catch(() => null);
      savedOrder = existingOnServer || await OrderService.createOrder(newOrder);
    } catch (e: any) {
      if (e?.code === 'STORE_SETUP_REQUIRED' || e?.status === 403) {
        pendingOrderIdRef.current = null;
        state.setIsCheckingOut(false);
        state.setIsCartOpen(false);
        await state.refreshDatabase();
        return;
      }
      console.warn('[OrderService] Fallback to local store:', e.message);
    }

    let orderToStore: Order = savedOrder || newOrder;

    // 2. If bank_transfer + upload now, finalize Cloudinary upload (if queued post-auth) & register bank slip atomically
    if (finalPaymentMethod === 'bank_transfer' && state.bankSlipTiming === 'now' && state.bankSlipUrl) {
      let resolvedSlipUrl = state.bankSlipUrl;
      let resolvedDetails = { ...(state.bankSlipDetails || {}) };

      if (resolvedSlipUrl.startsWith('data:')) {
        const uploaded = await uploadImageToCloudinary(resolvedSlipUrl, 'bank_deposit_slips', {
          fileName: resolvedDetails.originalFilename,
          orderId: orderToStore.id,
          purpose: 'bank_slip'
        });
        resolvedSlipUrl = uploaded.url;
        resolvedDetails = {
          ...resolvedDetails,
          uploadId: uploaded.uploadId || undefined,
          cloudinaryPublicId: uploaded.public_id,
          fileHash: uploaded.fileHash,
          resourceType: uploaded.resource_type,
          format: uploaded.format,
          originalFilename: uploaded.originalFilename,
          fileMimeType: uploaded.fileMimeType
        };
        state.setBankSlipUrl(resolvedSlipUrl);
        state.setBankSlipDetails(resolvedDetails as any);
      }

      const regRes = await registerBankSlipApi({
        orderId: orderToStore.id,
        uploadId: resolvedDetails.uploadId,
        referenceNo: resolvedDetails.referenceNo || orderToStore.id,
        amountLkr: Number(resolvedDetails.depositAmount || orderToStore.total),
        slipUrl: resolvedSlipUrl,
        cloudinaryPublicId: resolvedDetails.cloudinaryPublicId,
        depositorName: state.custName || activeCustomer?.name || 'Customer',
        depositDate: resolvedDetails.depositDate,
        bankName: resolvedDetails.bankName || 'Commercial Bank',
        branchName: resolvedDetails.branchName,
        lastFourDigits: resolvedDetails.lastFourDigits,
        notes: state.orderNotes,
        fileHash: resolvedDetails.fileHash,
        resourceType: resolvedDetails.resourceType as 'image' | 'raw',
        format: resolvedDetails.format,
        originalFilename: resolvedDetails.originalFilename,
        fileMimeType: resolvedDetails.fileMimeType
      });

      orderToStore = {
        ...orderToStore,
        payment_status: 'SLIP_SUBMITTED',
        bankSlipUrl: resolvedSlipUrl,
        bankSlipTiming: 'now',
        bankSlipUploadedAt: new Date().toISOString(),
        bankSlipDetails: {
          ...(resolvedDetails as any),
          slipId: regRes.slipId,
          referenceNo: regRes.referenceNo
        }
      };
    }

    if (state.db) {
      const updatedOrders = [orderToStore, ...(state.db.orders || []).filter(o => o.id !== orderToStore.id)];

      let updatedCustomers = [...((state.db.customers || []) as Customer[])];
      let customerToSave: Customer;
      if (matchedCustomer) {
        const allowPhoneChange = matchedCustomer.mobileLocked === false || matchedCustomer.mobileChangeStatus === 'approved' || !matchedCustomer.phone;
        customerToSave = {
          ...matchedCustomer,
          name: state.custName || matchedCustomer.name,
          firstName: state.custFirstName || matchedCustomer.firstName,
          surname: state.custSurname || matchedCustomer.surname,
          phone: allowPhoneChange ? (phone || matchedCustomer.phone) : matchedCustomer.phone,
          address: state.custAddress || matchedCustomer.address,
          addrHomeNo: state.addrHomeNo || matchedCustomer.addrHomeNo,
          addrStreet: state.addrStreet || matchedCustomer.addrStreet,
          addrLine1: state.addrLine1 || matchedCustomer.addrLine1,
          addrLine2: state.addrLine2 || matchedCustomer.addrLine2,
          postalCode: state.postalCode || matchedCustomer.postalCode,
          riskScore: Math.max(matchedCustomer.riskScore || 0, calculatedRisk)
        };
        updatedCustomers = updatedCustomers.map((c: Customer) =>
          c.id === matchedCustomer.id ? customerToSave : c
        );
      } else {
        customerToSave = {
          id: generateCustomerId(),
          name: state.custName || 'Valued Customer',
          firstName: state.custFirstName || '',
          surname: state.custSurname || '',
          email: email,
          phone: phone,
          address: state.custAddress || 'Store Pickup',
          addrHomeNo: state.addrHomeNo || '',
          addrStreet: state.addrStreet || '',
          addrLine1: state.addrLine1 || '',
          addrLine2: state.addrLine2 || '',
          postalCode: state.postalCode || '',
          createdAt: new Date().toISOString(),
          isBlacklisted: isBlacklisted,
          riskScore: calculatedRisk,
          mobileLocked: true
        };
        updatedCustomers.push(customerToSave);
      }

      CustomerService.saveCustomer(customerToSave).catch((e: any) => {
        console.warn('[CustomerService] Fallback customer sync:', e.message);
      });

      state.saveDatabase({ ...state.db, orders: updatedOrders, customers: updatedCustomers });
    }

    try {
      import('canvas-confetti').then(mod => {
        const fire = mod.default || mod;
        fire({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      }).catch(() => {});
    } catch {}

    pendingOrderIdRef.current = null;
    state.setActiveInvoiceOrder(orderToStore);
    state.setCart([]);
    state.setIsCheckingOut(false);
    state.setIsCartOpen(false);
    state.setBankSlipUrl('');
    state.setBankSlipTiming('now');
    state.setBankSlipDetails(undefined);
    state.setOrderNotes('');
  };

  return {
    handleAddToCart,
    updateCartQuantity,
    handlePlaceOrder
  };
}
