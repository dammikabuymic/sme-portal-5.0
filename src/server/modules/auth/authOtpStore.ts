export interface ServerOtpRecord {
  destination: string;
  code: string;
  type: 'email' | 'mobile' | 'whatsapp';
  purpose: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
  verified: boolean;
}

export const serverOtpStore = new Map<string, ServerOtpRecord>();
