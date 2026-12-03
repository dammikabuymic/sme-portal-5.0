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
import { md5HashUpper, secureTimingSafeEqual } from '../common/signatures';
import { generateRawUuid } from '../../../utils/idGenerator';

export class PayHereAdapter implements PaymentProvider {
  id = 'payhere';
  name = 'PayHere Payment Gateway';
  category = 'payment' as const;
  capabilities: PaymentCapability[] = ['CARD', 'QR', 'BANK_TRANSFER', 'REFUND'];

  get merchantId(): string {
    return process.env.PAYHERE_MERCHANT_ID || process.env.PAYHERE_SANDBOX_MERCHANT_ID || '';
  }

  get merchantSecret(): string {
    return process.env.PAYHERE_MERCHANT_SECRET || process.env.PAYHERE_SECRET || process.env.PAYHERE_SANDBOX_SECRET || '';
  }

  get isProduction(): boolean {
    return process.env.NODE_ENV === 'production' && !!process.env.PAYHERE_MERCHANT_ID;
  }

  isConfigured(): boolean {
    return !!(this.merchantId && this.merchantSecret);
  }

  async initializePayment(req: PaymentInitializationRequest): Promise<PaymentInitializationResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.id,
        paymentId: `PH-${req.orderId}-FAILED`,
        redirectUrl: '',
        error: 'PROVIDER_NOT_CONFIGURED: PayHere credentials are missing or unconfigured. Cannot initialize payment.'
      };
    }

    const formattedAmount = req.amount.toFixed(2);
    const hash = await this.generatePayHereHash(req.orderId, req.amount, req.currency);

    const gatewayUrl = this.isProduction 
      ? 'https://www.payhere.lk/pay/checkout' 
      : 'https://sandbox.payhere.lk/pay/checkout';

    return {
      success: true,
      provider: this.id,
      paymentId: `PH-${req.orderId}-${generateRawUuid().split('-')[0].toUpperCase()}`,
      redirectUrl: gatewayUrl,
      formData: {
        merchant_id: this.merchantId,
        return_url: req.returnUrl,
        cancel_url: req.cancelUrl,
        notify_url: req.notifyUrl,
        order_id: req.orderId,
        items: req.itemsDescription,
        currency: req.currency,
        amount: formattedAmount,
        first_name: req.customerName.split(' ')[0] || req.customerName,
        last_name: req.customerName.split(' ').slice(1).join(' ') || 'Customer',
        email: req.customerEmail,
        phone: req.customerPhone || '',
        address: 'Sri Lanka',
        city: 'Colombo',
        country: 'Sri Lanka',
        hash
      }
    };
  }

  async verifyPayment(req: PaymentVerificationRequest): Promise<PaymentVerificationResult> {
    const rawStatus = req.rawPayload?.statusCode || req.rawPayload?.status || '2'; // 2 = Success in PayHere
    const isSuccess = String(rawStatus) === '2' || String(rawStatus) === 'SUCCESS';
    const verified = await this.verifySignature({}, req.rawPayload || {});

    return {
      success: isSuccess && verified,
      provider: this.id,
      paymentId: req.paymentId || `PH-${req.orderId}`,
      orderId: req.orderId,
      transactionId: req.transactionId || req.rawPayload?.payment_id || `PH-TXN-${generateRawUuid().split('-')[0].toUpperCase()}`,
      amount: Number(req.rawPayload?.payhere_amount || 0),
      currency: String(req.rawPayload?.payhere_currency || 'LKR'),
      status: this.mapStatus(rawStatus),
      signatureVerified: verified,
      rawStatus: String(rawStatus),
      message: isSuccess ? 'PayHere transaction verified successfully.' : 'PayHere payment pending or failed.'
    };
  }

  async handleWebhook(headers: Record<string, string>, payload: any): Promise<WebhookProcessingResult> {
    const verified = await this.verifySignature(headers, payload);
    const orderId = payload.order_id || 'unknown';
    const eventId = payload.payment_id || payload.md5sig || (orderId !== 'unknown' ? `evt-ph-${orderId}` : 'evt-ph-event');
    const statusCode = payload.status_code || payload.statusCode || '2';
    const status = this.mapStatus(statusCode);

    return {
      success: verified,
      provider: this.id,
      eventId,
      eventType: 'payment_notification',
      idempotencyKey: eventId,
      orderId,
      transactionId: payload.payment_id || `PH-${orderId}`,
      paymentStatus: status,
      signatureVerified: verified,
      message: verified 
        ? `PayHere webhook event processed. Status: ${status}` 
        : 'PayHere webhook signature verification failed.'
    };
  }

  async verifySignature(_headers: Record<string, string>, payload: any): Promise<boolean> {
    if (!this.isConfigured() || !payload || !payload.md5sig) {
      return false;
    }

    const { merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig } = payload;
    
    // Merchant ID must match
    if (!merchant_id || String(merchant_id).trim() !== String(this.merchantId).trim()) {
      return false;
    }

    if (!order_id || payhere_amount === undefined || !payhere_currency || status_code === undefined) {
      return false;
    }

    const amountFormatted = Number(payhere_amount).toFixed(2);
    
    // Exact PayHere md5 hash verification formula:
    // md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + strtoupper(md5(merchant_secret)))
    const secretHash = await md5HashUpper(this.merchantSecret);
    const expectedHash = await md5HashUpper(
      `${merchant_id}${order_id}${amountFormatted}${payhere_currency}${status_code}${secretHash}`
    );

    return secureTimingSafeEqual(String(md5sig).toUpperCase(), expectedHash.toUpperCase());
  }

  private async generatePayHereHash(orderId: string, amount: number, currency: string): Promise<string> {
    const formattedAmount = amount.toFixed(2);
    const secretHash = await md5HashUpper(this.merchantSecret);
    return md5HashUpper(`${this.merchantId}${orderId}${formattedAmount}${currency}${secretHash}`);
  }

  private mapStatus(payHereCode: string | number): NormalizedPaymentStatus {
    const code = String(payHereCode);
    switch (code) {
      case '2':
      case 'SUCCESS':
        return 'PAID';
      case '0':
      case 'PENDING':
        return 'PENDING';
      case '-1':
      case 'CANCELLED':
        return 'CANCELLED';
      case '-2':
      case 'FAILED':
        return 'FAILED';
      case '-3':
      case 'CHARGEDBACK':
      case 'REFUNDED':
        return 'REFUNDED';
      default:
        return 'UNKNOWN';
    }
  }
}
