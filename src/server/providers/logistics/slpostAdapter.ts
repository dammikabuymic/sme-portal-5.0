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

export class SLPostAdapter implements LogisticsProvider {
  id = 'slpost';
  name = 'Sri Lanka Post Registered Parcel';
  category = 'logistics' as const;
  capabilities: LogisticsCapability[] = ['RATE_CALCULATION', 'TRACKING', 'COD'];

  private isProduction: boolean;

  constructor() {
    this.isProduction = process.env.NODE_ENV === 'production';
  }

  isConfigured(): boolean {
    return true; // SL Post is baseline Sri Lankan postal carrier
  }

  async calculateRate(req: ShippingRateRequest): Promise<ShippingRateResult> {
    const isWesternProvince = ['colombo', 'gampaha', 'kalutara'].includes(req.destinationDistrict.toLowerCase());
    const baseRate = isWesternProvince ? 350 : 500;
    const weightFee = Math.ceil(req.weightKg) * 100;
    const codFee = req.isCod ? Math.max(150, (req.declaredValueLkr || 0) * 0.01) : 0;

    return {
      success: true,
      provider: this.id,
      rateLkr: baseRate + weightFee + codFee,
      estimatedDays: isWesternProvince ? 2 : 4,
      codFeeLkr: codFee
    };
  }

  async createShipment(req: ShipmentCreationRequest): Promise<ShipmentCreationResult> {
    const trackingNumber = `SLP-${generateRawUuid().split('-')[0].toUpperCase()}-LK`;

    return {
      success: true,
      provider: this.id,
      shipmentId: `SHP-SLP-${req.orderId}`,
      trackingNumber,
      trackingUrl: `https://slpost.gov.lk/tracking?id=${trackingNumber}`,
      status: 'PICKUP_SCHEDULED'
    };
  }

  async getShipmentStatus(trackingNumber: string): Promise<{ status: NormalizedShipmentStatus; lastLocation?: string; updatedAt: string }> {
    return {
      status: 'IN_TRANSIT',
      lastLocation: 'Central Mail Exchange - Colombo 10',
      updatedAt: new Date().toISOString()
    };
  }
}
