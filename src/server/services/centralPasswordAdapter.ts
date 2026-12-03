import { getInstallationIdentity } from '../core/environment';
import { generateEventId, generateRawUuid } from '../../utils/idGenerator';

export interface CentralPasswordEvent {
  contractVersion: 'v1';
  eventId: string;
  eventType: 'PASSWORD_UPDATED' | 'PASSWORD_RESET' | 'ACCOUNT_UNLOCKED';
  installationId: string;
  tenantId: string;
  userId: string;
  userEmail: string;
  userRole?: string;
  performedBy: string;
  timestamp: string;
  idempotencyKey: string;
  metadata?: Record<string, any>;
  signature?: string;
}

export interface CentralPasswordSyncResult {
  success: boolean;
  contractVersion: string;
  status: 'STANDALONE_LOCAL' | 'DELIVERED' | 'DISPATCH_FAILED' | 'DISABLED';
  eventId: string;
  endpoint?: string;
  message: string;
  error?: string;
}

export class CentralPasswordAdapter {
  private static readonly CONTRACT_VERSION = 'v1';

  /**
   * Generates HMAC-SHA256 signature for outgoing central password event payload.
   * Uses CENTRAL_UPGRADE_SECRET or JWT_SECRET as signing key.
   */
  private static async signPayload(payloadString: string, secret: string): Promise<string> {
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
      const encoder = new TextEncoder();
      const key = await globalThis.crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );
      const signatureBuffer = await globalThis.crypto.subtle.sign(
        'HMAC',
        key,
        encoder.encode(payloadString)
      );
      return Array.from(new Uint8Array(signatureBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    const nodeCryptoMod = 'node:crypto';
    const nodeCrypto = await import(/* @vite-ignore */ nodeCryptoMod);
    return nodeCrypto.createHmac('sha256', secret).update(payloadString).digest('hex');
  }

  /**
   * Retrieves current Central Password Management configuration status.
   */
  static getStatus(): {
    configured: boolean;
    serviceUrl: string | null;
    contractVersion: string;
    mode: 'STANDALONE_LOCAL' | 'CENTRAL_INTEGRATED';
    lastSyncTimestamp?: string;
  } {
    const serviceUrl = process.env.CENTRAL_PASSWORD_SERVICE_URL || process.env.CENTRAL_SETUP_URL || null;
    const configured = Boolean(serviceUrl && serviceUrl.trim().length > 0);

    return {
      configured,
      serviceUrl,
      contractVersion: this.CONTRACT_VERSION,
      mode: configured ? 'CENTRAL_INTEGRATED' : 'STANDALONE_LOCAL'
    };
  }

  /**
   * Dispatches an auditable password lifecycle event to the configured Central Service.
   * CRITICAL GUARANTEE:
   * 1. NEVER transmits plaintext passwords or password hashes.
   * 2. NEVER fails or blocks local authentication if the central service is unreachable or offline.
   * 3. Always operates with replay and idempotency protection.
   */
  static async dispatchEvent(params: {
    eventType: 'PASSWORD_UPDATED' | 'PASSWORD_RESET' | 'ACCOUNT_UNLOCKED';
    userId: string;
    userEmail: string;
    userRole?: string;
    performedBy: string;
    tenantId?: string;
    metadata?: Record<string, any>;
  }): Promise<CentralPasswordSyncResult> {
    const identity = getInstallationIdentity();
    const serviceUrl = process.env.CENTRAL_PASSWORD_SERVICE_URL || process.env.CENTRAL_SETUP_URL;
    const eventId = generateEventId();
    const idempotencyKey = `idemp-cpw-${params.eventType.toLowerCase()}-${params.userId}-${generateRawUuid()}`;
    const timestamp = new Date().toISOString();

    const event: CentralPasswordEvent = {
      contractVersion: this.CONTRACT_VERSION,
      eventId,
      eventType: params.eventType,
      installationId: identity.installationId,
      tenantId: params.tenantId || 'default-tenant',
      userId: params.userId,
      userEmail: params.userEmail.toLowerCase().trim(),
      userRole: params.userRole,
      performedBy: params.performedBy,
      timestamp,
      idempotencyKey,
      metadata: params.metadata || {}
    };

    // If Central service URL is not configured or is a non-URL placeholder, record standalone local execution safely
    let normalizedBaseUrl: string | null = null;
    if (serviceUrl && serviceUrl.trim()) {
      try {
        const parsed = new URL(serviceUrl.trim());
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          normalizedBaseUrl = serviceUrl.trim().replace(/\/$/, '');
        }
      } catch {
        normalizedBaseUrl = null;
      }
    }
    if (!normalizedBaseUrl) {
      return {
        success: true,
        contractVersion: this.CONTRACT_VERSION,
        status: 'STANDALONE_LOCAL',
        eventId,
        message: 'Executed locally in standalone mode. Central password service is not configured.'
      };
    }

    const signingSecret = process.env.CENTRAL_UPGRADE_SECRET || process.env.JWT_SECRET;
    if (!signingSecret) {
      return {
        success: false,
        contractVersion: this.CONTRACT_VERSION,
        status: 'DISABLED',
        eventId,
        message: 'Central event signing secret is not configured in environment variables.'
      };
    }
    const payloadToSign = JSON.stringify({
      contractVersion: event.contractVersion,
      eventId: event.eventId,
      eventType: event.eventType,
      installationId: event.installationId,
      tenantId: event.tenantId,
      userId: event.userId,
      userEmail: event.userEmail,
      performedBy: event.performedBy,
      timestamp: event.timestamp,
      idempotencyKey: event.idempotencyKey
    });

    event.signature = await this.signPayload(payloadToSign, signingSecret);

    try {
      const endpoint = `${normalizedBaseUrl}/api/v1/central/password-lifecycle`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000); // Strict 2s timeout

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Installation-ID': identity.installationId,
          'X-Contract-Version': this.CONTRACT_VERSION,
          'X-Event-Signature': event.signature,
          'Idempotency-Key': idempotencyKey
        },
        body: JSON.stringify(event),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Central service HTTP error');
        console.warn(`[CentralPasswordAdapter] Event dispatch rejected by central endpoint (${response.status}):`, errorText);
        return {
          success: false,
          contractVersion: this.CONTRACT_VERSION,
          status: 'DISPATCH_FAILED',
          eventId,
          endpoint,
          message: `Central endpoint responded with HTTP ${response.status}`,
          error: errorText
        };
      }

      return {
        success: true,
        contractVersion: this.CONTRACT_VERSION,
        status: 'DELIVERED',
        eventId,
        endpoint,
        message: `Successfully synchronized ${params.eventType} event with central password registry.`
      };
    } catch (err: any) {
      console.warn(`[CentralPasswordAdapter] Failed to contact central endpoint (${err.message}). Local authentication remains healthy.`);
      return {
        success: false,
        contractVersion: this.CONTRACT_VERSION,
        status: 'DISPATCH_FAILED',
        eventId,
        endpoint: serviceUrl,
        message: `Outbound central sync unreachable: ${err.message}. Local authentication preserved.`,
        error: err.message
      };
    }
  }
}
