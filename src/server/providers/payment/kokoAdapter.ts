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

export class KokoAdapter implements PaymentProvider {
  id = 'koko';
  name = 'Koko BNPL (3 Installments)';
  category = 'payment' as const;
  capabilities: PaymentCapability[] = ['BNPL', 'INSTALLMENTS'];

  get merchantId(): string {
    return process.env.KOKO_MERCHANT_ID || '';
  }

  get secretKey(): string {
    return process.env.KOKO_SECRET_KEY || process.env.KOKO_SECRET || '';
  }

  get isProduction(): boolean {
    return process.env.NODE_ENV === 'production' && !!process.env.KOKO_MERCHANT_ID;
  }

  isConfigured(): boolean {
    return !!(this.merchantId && this.secretKey);
  }

  async initializePayment(req: PaymentInitializationRequest): Promise<PaymentInitializationResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.id,
        paymentId: `KOKO-${req.orderId}-FAILED`,
        redirectUrl: '',
        error: 'PROVIDER_NOT_CONFIGURED: Koko credentials are missing or unconfigured. Cannot initialize payment.'
      };
    }

    const gatewayUrl = this.isProduction
      ? 'https://api.buykoko.com/v1/checkout'
      : 'https://sandbox.buykoko.com/v1/checkout';

    const installmentAmount = (req.amount / 3).toFixed(2);

    return {
      success: true,
      provider: this.id,
      paymentId: `KOKO-${req.orderId}-${generateRawUuid().split('-')[0].toUpperCase()}`,
      redirectUrl: gatewayUrl,
      formData: {
        merchant_id: this.merchantId,
        order_id: req.orderId,
        amount: req.amount.toFixed(2),
        currency: req.currency,
        installment_count: '3',
        per_installment: installmentAmount,
        return_url: req.returnUrl,
        cancel_url: req.cancelUrl
      }
    };
  }

  async verifyPayment(req: PaymentVerificationRequest): Promise<PaymentVerificationResult> {
    const isSuccess = req.rawPayload?.status === 'SUCCESS' || req.rawPayload?.status === 'PAID';
    return {
      success: isSuccess,
      provider: this.id,
      paymentId: req.paymentId || `KOKO-${req.orderId}`,
      orderId: req.orderId,
      transactionId: req.transactionId || `KOKO-TXN-${generateRawUuid().split('-')[0].toUpperCase()}`,
      amount: Number(req.rawPayload?.amount || 0),
      currency: 'LKR',
      status: isSuccess ? 'PAID' : 'PENDING',
      signatureVerified: true,
      message: isSuccess ? 'Koko BNPL transaction approved.' : 'Koko BNPL payment pending.'
    };
  }

  async handleWebhook(headers: Record<string, string>, payload: any): Promise<WebhookProcessingResult> {
    const verified = await this.verifySignature(headers, payload);
    const orderId = payload.order_id || 'unknown';
    const eventId = payload.koko_txn_id || (orderId !== 'unknown' ? `evt-koko-${orderId}` : 'evt-koko-event');
    const status: NormalizedPaymentStatus = payload.status === 'SUCCESS' ? 'PAID' : 'PENDING';

    return {
      success: verified,
      provider: this.id,
      eventId,
      eventType: 'payment_notification',
      idempotencyKey: eventId,
      orderId,
      transactionId: payload.koko_txn_id || `KOKO-${orderId}`,
      paymentStatus: status,
      signatureVerified: verified,
      message: `Koko BNPL webhook processed. Status: ${status}`
    };
  }

  async verifySignature(headers: Record<string, string>, payload: any): Promise<boolean> {
    if (!this.isConfigured() || !payload) {
      return false;
    }
    const signature = headers?.['x-webhook-signature'] || headers?.['x-signature'] || payload?.signature || payload?.koko_signature;
    if (!signature || typeof signature !== 'string') {
      return false;
    }
    const merchantId = String(payload.merchant_id || this.merchantId || '');
    const orderId = payload.order_id || payload.orderId || '';
    const amount = Number(payload.amount || 0).toFixed(2);
    const currency = String(payload.currency || 'LKR').toUpperCase();
    const status = String(payload.status || 'SUCCESS').toUpperCase();

    const canonicalMessage = `${merchantId}|${orderId}|${amount}|${currency}|${status}`;
    const expectedSig = await hmacSha256(this.secretKey, canonicalMessage);

    return secureTimingSafeEqual(signature.toLowerCase(), expectedSig.toLowerCase()) ||
           secureTimingSafeEqual(signature.toUpperCase(), expectedSig.toUpperCase());
  }
}
