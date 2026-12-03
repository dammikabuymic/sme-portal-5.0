/**
 * In-memory session, activity, revocation, and IP binding tracker for EdgeAuthService.
 */
export class EdgeSessionTracker {
  private static revokedTokens = new Set<string>();
  private static tokenLastActiveMap = new Map<string, number>();
  private static activeUserTokens = new Map<string, string[]>();
  private static tokenClientIpMap = new Map<string, string>();

  static recordTokenActivity(token: string, timestampMs: number = Date.now()): void {
    if (token) {
      this.tokenLastActiveMap.set(token.trim(), timestampMs);
    }
  }

  static registerUserSession(
    email: string,
    token: string,
    options?: {
      clientIp?: string;
      restrictConcurrentSessions?: boolean;
      maxConcurrentSessions?: number;
      enforceIpBinding?: boolean;
    }
  ): void {
    if (!email || !token) return;
    const normEmail = email.toLowerCase().trim();
    const cleanToken = token.trim();
    this.recordTokenActivity(cleanToken);

    if (options?.enforceIpBinding && options?.clientIp) {
      this.tokenClientIpMap.set(cleanToken, options.clientIp.trim());
    }

    const existing = (this.activeUserTokens.get(normEmail) || []).filter(
      (t) => t !== cleanToken && !this.isTokenRevoked(t)
    );
    existing.push(cleanToken);

    if (options?.restrictConcurrentSessions) {
      const cap = Math.max(1, Math.min(10, Number(options.maxConcurrentSessions) || 2));
      while (existing.length > cap) {
        const evicted = existing.shift();
        if (evicted) {
          this.invalidateToken(evicted);
        }
      }
    }

    this.activeUserTokens.set(normEmail, existing);
  }

  static getActiveSessionCount(): number {
    let count = 0;
    for (const [email, list] of this.activeUserTokens.entries()) {
      const valid = list.filter((t) => !this.isTokenRevoked(t));
      if (valid.length !== list.length) {
        this.activeUserTokens.set(email, valid);
      }
      count += valid.length;
    }
    return count;
  }

  static getRevokedTokenCount(): number {
    return this.revokedTokens.size;
  }

  static isClientIpValidForToken(token: string, clientIp?: string, enforceIpBinding?: boolean): boolean {
    if (!enforceIpBinding || !token) return true;
    const boundIp = this.tokenClientIpMap.get(token.trim());
    if (!boundIp || !clientIp) return true;
    return boundIp === clientIp.trim();
  }

  private static extractUnverifiedIatMs(token: string): number | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=');
      const jsonStr = typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf-8');
      const payload = JSON.parse(jsonStr);
      if (typeof payload?.iat === 'number' && Number.isFinite(payload.iat)) {
        return payload.iat * 1000;
      }
    } catch {}
    return null;
  }

  static isTokenExpiredByIdle(token: string, timeoutMinutes: number = 30): boolean {
    if (!token) return true;
    const cleanToken = token.trim();
    const lastActive = this.tokenLastActiveMap.get(cleanToken);
    if (!lastActive) {
      const iatMs = this.extractUnverifiedIatMs(cleanToken);
      if (iatMs !== null) {
        const elapsedMinutesFromIat = (Date.now() - iatMs) / (60 * 1000);
        if (elapsedMinutesFromIat > timeoutMinutes) {
          return true;
        }
        this.tokenLastActiveMap.set(cleanToken, iatMs);
        return false;
      }
      this.tokenLastActiveMap.set(cleanToken, Date.now());
      return false;
    }
    const elapsedMinutes = (Date.now() - lastActive) / (60 * 1000);
    return elapsedMinutes > timeoutMinutes;
  }

  static invalidateToken(token: string): void {
    if (token) {
      const cleanToken = token.trim();
      this.revokedTokens.add(cleanToken);
      this.tokenLastActiveMap.delete(cleanToken);
      this.tokenClientIpMap.delete(cleanToken);
    }
  }

  static isTokenRevoked(token: string): boolean {
    return this.revokedTokens.has(token.trim());
  }
}
