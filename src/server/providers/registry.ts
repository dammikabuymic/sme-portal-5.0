import { PaymentProvider, LogisticsProvider, ProviderHealthStatus } from './types';
import { PayHereAdapter } from './payment/payhereAdapter';
import { WebXPayAdapter } from './payment/webxpayAdapter';
import { GenieAdapter } from './payment/genieAdapter';
import { KokoAdapter } from './payment/kokoAdapter';
import { SLPostAdapter } from './logistics/slpostAdapter';
import { CourierAdapter } from './logistics/courierAdapter';

export class ProviderRegistry {
  private paymentProviders = new Map<string, PaymentProvider>();
  private logisticsProviders = new Map<string, LogisticsProvider>();

  constructor() {
    this.registerPaymentProvider(new PayHereAdapter());
    this.registerPaymentProvider(new WebXPayAdapter());
    this.registerPaymentProvider(new GenieAdapter());
    this.registerPaymentProvider(new KokoAdapter());

    this.registerLogisticsProvider(new SLPostAdapter());
    this.registerLogisticsProvider(new CourierAdapter());
  }

  registerPaymentProvider(provider: PaymentProvider) {
    this.paymentProviders.set(provider.id, provider);
  }

  registerLogisticsProvider(provider: LogisticsProvider) {
    this.logisticsProviders.set(provider.id, provider);
  }

  getPaymentProvider(id: string): PaymentProvider | null {
    return this.paymentProviders.get(id.toLowerCase()) || null;
  }

  getLogisticsProvider(id: string): LogisticsProvider | null {
    return this.logisticsProviders.get(id.toLowerCase()) || null;
  }

  getAllPaymentProviders(): PaymentProvider[] {
    return Array.from(this.paymentProviders.values());
  }

  getAllLogisticsProviders(): LogisticsProvider[] {
    return Array.from(this.logisticsProviders.values());
  }

  getHealthSummary(): ProviderHealthStatus[] {
    const statuses: ProviderHealthStatus[] = [];

    for (const p of this.paymentProviders.values()) {
      const configured = p.isConfigured();
      statuses.push({
        id: p.id,
        name: p.name,
        category: 'payment',
        configured,
        environment: configured ? (process.env.NODE_ENV === 'production' ? 'production' : 'sandbox') : 'unconfigured',
        capabilities: p.capabilities,
        lastCheckTime: new Date().toISOString(),
        status: configured ? 'healthy' : 'unconfigured'
      });
    }

    for (const l of this.logisticsProviders.values()) {
      const configured = l.isConfigured();
      statuses.push({
        id: l.id,
        name: l.name,
        category: 'logistics',
        configured,
        environment: configured ? (process.env.NODE_ENV === 'production' ? 'production' : 'sandbox') : 'unconfigured',
        capabilities: l.capabilities,
        lastCheckTime: new Date().toISOString(),
        status: configured ? 'healthy' : 'unconfigured'
      });
    }

    return statuses;
  }
}

// Global Registry Singleton
export const globalProviderRegistry = new ProviderRegistry();
