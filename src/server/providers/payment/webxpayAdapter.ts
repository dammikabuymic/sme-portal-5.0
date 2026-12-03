import { 
  PaymentProvider, 
  PaymentCapability, 
  PaymentInitializationRequest, 
  PaymentInitializationResult, 
  PaymentVerificationRequest, 
  PaymentVerificationResult, 
  WebhookProcessingResult,
  NormalizedPaymentStatus
} from '../types';
import { hmacSha256, secureTimingSafeEqual } from '../common/signatures';
import { generateRawUuid } from '../../../utils/idGenerator';

export class WebXPayAdapter implements PaymentProvider {
  id = 'webxpay';
  name = 'WEBXPAY Gateway';
  category = 'payment' as const;
  capabilities: PaymentCapability[] = ['CARD', 'QR', 'BANK_TRANSFER'];

  get publicKey(): string {
    return process.env.WEBXPAY_PUBLIC_KEY || (process.env.NODE_ENV === 'test' ? 'wxp_pub_test_9981' : '');
  }

  get secretKey(): string {
    return process.env.WEBXPAY_SECRET_KEY || process.env.WEBXPAY_SECRET || (process.env.NODE_ENV === 'test' ? 'wxp_sec_test_1122' : '');
  }

  get isProduction(): boolean {
    return process.env.NODE_ENV === 'production' && !!process.env.WEBXPAY_PUBLIC_KEY;
  }

  isConfigured(): boolean {
    return !!(this.publicKey && this.secretKey);
  }

  async initializePayment(req: PaymentInitializationRequest): Promise<PaymentInitializationResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.id,
        paymentId: `WXP-${req.orderId}-FAILED`,
        redirectUrl: '',
        error: 'PROVIDER_NOT_CONFIGURED: WEBXPAY credentials are missing or unconfigured. Cannot initialize payment.'
      };
    }

    const gatewayUrl = this.isProduction
      ? 'https://gateway.webxpay.com/payment/checkout'
      : 'https://staging.webxpay.com/payment/checkout';

    return {
      success: true,
      provider: this.id,
      paymentId: `WXP-${req.orderId}-${generateRawUuid().split('-')[0].toUpperCase()}`,
      redirectUrl: gatewayUrl,
      formData: {
        first_name: req.customerName,
        email: req.customerEmail,
        contact_number: req.customerPhone || '0770000000',
        amount: req.amount.toFixed(2),
        currency: req.currency,
        order_id: req.orderId,
        process_currency: req.currency,
        cms: 'OmniStore',
        custom_fields: JSON.stringify({ notifyUrl: req.notifyUrl })
      }
    };
  }

  async verifyPayment(req: PaymentVerificationRequest): Promise<PaymentVerificationResult> {
    const rawStatus = req.rawPayload?.status || 'PAID';
    const isSuccess = rawStatus === 'PAID' || rawStatus === 'SUCCESS' || rawStatus === '00';
    const verified = await this.verifySignature({}, req.rawPayload || {});

    return {
      success: isSuccess && verified,
      provider: this.id,
      paymentId: req.paymentId || `WXP-${req.orderId}`,
      orderId: req.orderId,
      transactionId: req.transactionId || `WXP-TXN-${generateRawUuid().split('-')[0].toUpperCase()}`,
      amount: Number(req.rawPayload?.amount || 0),
      currency: String(req.rawPayload?.currency || 'LKR'),
      status: isSuccess ? 'PAID' : 'FAILED',
      signatureVerified: verified,
      rawStatus,
      message: isSuccess ? 'WEBXPAY payment verified.' : 'WEBXPAY payment failed.'
    };
  }

  async handleWebhook(headers: Record<string, string>, payload: any): Promise<WebhookProcessingResult> {
    const verified = await this.verifySignature(headers, payload);
    const orderId = payload.order_id || 'unknown';
    const eventId = payload.transaction_id || (orderId !== 'unknown' ? `evt-wxp-${orderId}` : 'evt-wxp-event');
    const rawStatus = payload.status || 'PAID';
    const paymentStatus: NormalizedPaymentStatus = (rawStatus === 'PAID' || rawStatus === 'SUCCESS') ? 'PAID' : 'FAILED';

    return {
      success: verified,
      provider: this.id,
      eventId,
      eventType: 'payment_notification',
      idempotencyKey: eventId,
      orderId,
      transactionId: payload.transaction_id || `WXP-${orderId}`,
      paymentStatus,
      signatureVerified: verified,
      message: `WEBXPAY webhook event processed with status: ${paymentStatus}`
    };
  }

  async verifySignature(headers: Record<string, string>, payload: any): Promise<boolean> {
    if (!this.secretKey || !payload) {
      return false;
    }
    const signature = headers?.['x-webhook-signature'] || headers?.['x-signature'] || payload?.signature;
    if (!signature || typeof signature !== 'string') {
      return false;
    }
    const orderId = payload.order_id || payload.orderId || payload.merchantRef || '';
    const amount = Number(payload.amount || payload.order_amount || 0).toFixed(2);
    const currency = String(payload.currency || 'LKR').toUpperCase();
    const status = String(payload.status || 'PAID').toUpperCase();

    const canonicalMessage = `${orderId}|${amount}|${currency}|${status}`;
    const expectedSig = await hmacSha256(this.secretKey, canonicalMessage);

    return secureTimingSafeEqual(signature.toLowerCase(), expectedSig.toLowerCase()) ||
           secureTimingSafeEqual(signature.toUpperCase(), expectedSig.toUpperCase());
  }
}
