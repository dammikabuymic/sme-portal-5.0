import { 
  LogisticsProvider, 
  LogisticsCapability, 
  ShippingRateRequest, 
  ShippingRateResult, 
  ShipmentCreationRequest, 
  ShipmentCreationResult, 
  NormalizedShipmentStatus 
} from '../types';
import { generateRawUuid } from '../../../utils/idGenerator';

export class CourierAdapter implements LogisticsProvider {
  id = 'courier';
  name = 'Express Courier Dispatch (Pronto / Domex / Prompt)';
  category = 'logistics' as const;
  capabilities: LogisticsCapability[] = ['LABEL_GENERATION', 'TRACKING', 'RATE_CALCULATION', 'PICKUP_SCHEDULE', 'COD'];

  get apiKey(): string {
    return process.env.COURIER_API_KEY || '';
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async calculateRate(req: ShippingRateRequest): Promise<ShippingRateResult> {
    const isWesternProvince = ['colombo', 'gampaha', 'kalutara'].includes(req.destinationDistrict.toLowerCase());
    const baseRate = isWesternProvince ? 400 : 650;
    const codFee = req.isCod ? 100 : 0;

    return {
      success: true,
      provider: this.id,
      rateLkr: baseRate + codFee,
      estimatedDays: isWesternProvince ? 1 : 2,
      codFeeLkr: codFee
    };
  }

  async createShipment(req: ShipmentCreationRequest): Promise<ShipmentCreationResult> {
    const trackingNumber = `CXR-${req.orderId}-${generateRawUuid().split('-')[0].toUpperCase()}`;

    return {
      success: true,
      provider: this.id,
      shipmentId: `SHP-CXR-${req.orderId}`,
      trackingNumber,
      trackingUrl: `https://track.courier.lk/parcel/${trackingNumber}`,
      labelUrl: `/api/v1/shipments/label/${trackingNumber}`,
      status: 'PICKUP_SCHEDULED'
    };
  }

  async getShipmentStatus(trackingNumber: string): Promise<{ status: NormalizedShipmentStatus; lastLocation?: string; updatedAt: string }> {
    return {
      status: 'OUT_FOR_DELIVERY',
      lastLocation: 'Regional Dispatch Hub - Kandy',
      updatedAt: new Date().toISOString()
    };
  }
}
