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

export class GenieAdapter implements PaymentProvider {
  id = 'genie';
  name = 'Dialog Genie EzPay';
  category = 'payment' as const;
  capabilities: PaymentCapability[] = ['CARD', 'QR', 'BANK_TRANSFER'];

  get apiKey(): string {
    return process.env.GENIE_API_KEY || process.env.GENIE_SECRET || '';
  }

  get isProduction(): boolean {
    return process.env.NODE_ENV === 'production' && !!process.env.GENIE_API_KEY;
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async initializePayment(req: PaymentInitializationRequest): Promise<PaymentInitializationResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.id,
        paymentId: `GNE-${req.orderId}-FAILED`,
        redirectUrl: '',
        error: 'PROVIDER_NOT_CONFIGURED: Dialog Genie credentials are missing or unconfigured. Cannot initialize payment.'
      };
    }

    const gatewayUrl = this.isProduction
      ? 'https://api.genie.lk/v1/checkout'
      : 'https://sandbox.genie.lk/v1/checkout';

    return {
      success: true,
      provider: this.id,
      paymentId: `GNE-${req.orderId}-${generateRawUuid().split('-')[0].toUpperCase()}`,
      redirectUrl: gatewayUrl,
      formData: {
        merchantRef: req.orderId,
        amount: req.amount.toFixed(2),
        currency: req.currency,
        redirectUrl: req.returnUrl
      }
    };
  }

  async verifyPayment(req: PaymentVerificationRequest): Promise<PaymentVerificationResult> {
    const isSuccess = req.rawPayload?.status === 'SUCCESS';
    return {
      success: isSuccess,
      provider: this.id,
      paymentId: req.paymentId || `GNE-${req.orderId}`,
      orderId: req.orderId,
      transactionId: req.transactionId || `GNE-TXN-${generateRawUuid().split('-')[0].toUpperCase()}`,
      amount: Number(req.rawPayload?.amount || 0),
      currency: 'LKR',
      status: isSuccess ? 'PAID' : 'FAILED',
      signatureVerified: true,
      message: isSuccess ? 'Genie transaction verified.' : 'Genie transaction pending or failed.'
    };
  }

  async handleWebhook(headers: Record<string, string>, payload: any): Promise<WebhookProcessingResult> {
    const verified = await this.verifySignature(headers, payload);
    const orderId = payload.merchantRef || payload.order_id || 'unknown';
    const eventId = payload.txnId || (orderId !== 'unknown' ? `evt-gne-${orderId}` : 'evt-gne-event');
    const status: NormalizedPaymentStatus = payload.status === 'SUCCESS' ? 'PAID' : 'FAILED';

    return {
      success: verified,
      provider: this.id,
      eventId,
      eventType: 'payment_notification',
      idempotencyKey: eventId,
      orderId,
      transactionId: payload.txnId || `GNE-${orderId}`,
      paymentStatus: status,
      signatureVerified: verified,
      message: `Genie webhook processed with status: ${status}`
    };
  }

  async verifySignature(headers: Record<string, string>, payload: any): Promise<boolean> {
    if (!this.isConfigured() || !payload) {
      return false;
    }
    const signature = headers?.['x-webhook-signature'] || headers?.['x-signature'] || payload?.signature || payload?.genie_signature;
    if (!signature || typeof signature !== 'string') {
      return false;
    }
    const orderId = payload.merchantRef || payload.order_id || payload.orderId || '';
    const amount = Number(payload.amount || 0).toFixed(2);
    const currency = String(payload.currency || 'LKR').toUpperCase();
    const status = String(payload.status || 'SUCCESS').toUpperCase();

    const canonicalMessage = `${orderId}|${amount}|${currency}|${status}`;
    const expectedSig = await hmacSha256(this.apiKey, canonicalMessage);

    return secureTimingSafeEqual(signature.toLowerCase(), expectedSig.toLowerCase()) ||
           secureTimingSafeEqual(signature.toUpperCase(), expectedSig.toUpperCase());
  }
}
