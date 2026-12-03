import { useState, useEffect, useCallback, useRef } from 'react';

interface UseSessionTimeoutOptions {
  timeoutMinutes: number;
  onLogout?: (reason?: string) => void;
  activeToken?: string | null;
}

interface UseSessionTimeoutReturn {
  isWarningModalOpen: boolean;
  countdownSeconds: number;
  warningWindowSeconds: number;
  isScreenLocked: boolean;
  extendSession: () => Promise<void>;
  lockConsole: () => void;
  unlockConsole: (password: string) => Promise<{ success: boolean; error?: string }>;
  logoutSession: (reason?: string) => void;
  isExtending: boolean;
}

export function useSessionTimeout({
  timeoutMinutes = 30,
  onLogout,
  activeToken,
}: UseSessionTimeoutOptions): UseSessionTimeoutReturn {
  // Ensure timeout is a positive integer between 1 and 120 minutes
  const validTimeoutMinutes = Math.max(1, Math.min(120, Number(timeoutMinutes) || 30));
  const totalTimeoutSeconds = validTimeoutMinutes * 60;
  const warningWindowSeconds = Math.min(60, Math.max(10, Math.floor(totalTimeoutSeconds * 0.25)));

  const [idleSeconds, setIdleSeconds] = useState(0);
  const [isWarningModalOpen, setIsWarningModalOpen] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(warningWindowSeconds);
  const [isScreenLocked, setIsScreenLocked] = useState(false);
  const [isExtending, setIsExtending] = useState(false);

  const lastActivityRef = useRef<number>(Date.now());
  const lastRefreshRef = useRef<number>(Date.now());
  const tokenRef = useRef<string | null>(activeToken || null);

  useEffect(() => {
    tokenRef.current = activeToken || null;
    lastRefreshRef.current = Date.now();
  }, [activeToken]);

  useEffect(() => {
    if (!isWarningModalOpen) {
      setCountdownSeconds(warningWindowSeconds);
    }
  }, [warningWindowSeconds, isWarningModalOpen]);

  // Safe, immediate logout handler (never blocks UI exit on network round-trip)
  const logoutSession = useCallback(
    (reason = 'inactivity') => {
      setIsWarningModalOpen(false);
      setIsScreenLocked(false);
      if (reason === 'inactivity') {
        try {
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
          };
          if (tokenRef.current) {
            headers['Authorization'] = `Bearer ${tokenRef.current}`;
          }
          fetch('/api/v1/auth/logout', {
            method: 'POST',
            headers,
            credentials: 'include',
            keepalive: true,
            body: JSON.stringify({ reason }),
          }).catch(() => {});
        } catch {
          // Non-blocking
        }
      }
      if (onLogout) {
        onLogout(reason);
      }
    },
    [onLogout]
  );

  // Extend / refresh session with backend heartbeat
  const extendSession = useCallback(async () => {
    setIsExtending(true);
    let sessionExpired = false;
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (tokenRef.current) {
        headers['Authorization'] = `Bearer ${tokenRef.current}`;
      }
      const res = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        headers,
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        lastRefreshRef.current = Date.now();
        if (data.token) {
          tokenRef.current = data.token;
          try {
            if (data.user?.role === 'Customer') {
              sessionStorage.setItem('customerToken', data.token);
            } else {
              sessionStorage.setItem('csrlmpToken', data.token);
            }
          } catch {}
        }
      } else if (res.status === 401) {
        sessionExpired = true;
      }
    } catch (err) {
      console.warn('[SessionManager] Heartbeat extension error:', err);
    } finally {
      setIsExtending(false);
      if (sessionExpired) {
        logoutSession('inactivity');
      } else {
        const now = Date.now();
        lastActivityRef.current = now;
        try {
          sessionStorage.setItem('last_active_timestamp', String(now));
        } catch {}
        setIdleSeconds(0);
        setIsWarningModalOpen(false);
        setCountdownSeconds(warningWindowSeconds);
      }
    }
  }, [warningWindowSeconds, logoutSession]);

  // Lock console immediately
  const lockConsole = useCallback(() => {
    setIsScreenLocked(true);
    setIsWarningModalOpen(false);
  }, []);

  // Unlock console with user password verification
  const unlockConsole = useCallback(async (password: string) => {
    if (!password) {
      return { success: false, error: 'Password is required to unlock console.' };
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (tokenRef.current) {
        headers['Authorization'] = `Bearer ${tokenRef.current}`;
      }

      const res = await fetch('/api/v1/auth/verify-password', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const now = Date.now();
        setIsScreenLocked(false);
        lastActivityRef.current = now;
        try {
          sessionStorage.setItem('last_active_timestamp', String(now));
        } catch {}
        setIdleSeconds(0);
        setIsWarningModalOpen(false);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Incorrect password. Unlock failed.' };
      }
    } catch {
      return { success: false, error: 'Network error verifying password.' };
    }
  }, []);

  // Activity listeners to update lastActivity timestamp and keep server session alive while active
  useEffect(() => {
    const refreshIntervalMs = Math.max(15000, Math.floor(validTimeoutMinutes * 30000));

    const handleActivity = () => {
      // If warning modal is open or screen is locked, do NOT passively reset timer via mouse movement
      if (isWarningModalOpen || isScreenLocked) return;

      const now = Date.now();
      // Throttle activity updates to once every 2 seconds for performance
      if (now - lastActivityRef.current > 2000) {
        lastActivityRef.current = now;
        try {
          sessionStorage.setItem('last_active_timestamp', String(now));
        } catch {}
        setIdleSeconds(0);
      }

      if (tokenRef.current && now - lastRefreshRef.current >= refreshIntervalMs) {
        lastRefreshRef.current = now;
        fetch('/api/v1/auth/refresh', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenRef.current}`,
          },
          credentials: 'include',
        })
          .then(async (res) => {
            if (res.ok) {
              const data = await res.json().catch(() => ({}));
              if (data.token) {
                tokenRef.current = data.token;
                try {
                  if (data.user?.role === 'Customer') {
                    sessionStorage.setItem('customerToken', data.token);
                  } else {
                    sessionStorage.setItem('csrlmpToken', data.token);
                  }
                } catch {}
              }
            } else if (res.status === 401) {
              const data = await res.json().catch(() => ({}));
              if (data?.code === 'SESSION_EXPIRED') {
                logoutSession('inactivity');
              }
            }
          })
          .catch(() => {});
      }
    };

    const handleVisibilityOrFocus = () => {
      if (isScreenLocked) return;
      // Read latest cross-tab timestamp if available
      try {
        const stored = Number(sessionStorage.getItem('last_active_timestamp') || 0);
        if (stored > lastActivityRef.current) {
          lastActivityRef.current = stored;
        }
      } catch {}

      const elapsed = Math.floor((Date.now() - lastActivityRef.current) / 1000);
      if (elapsed >= totalTimeoutSeconds) {
        // Expired while asleep or inactive in another tab
        logoutSession('inactivity');
      } else if (elapsed >= Math.max(0, totalTimeoutSeconds - warningWindowSeconds)) {
        setIsWarningModalOpen(true);
        setCountdownSeconds(Math.max(1, totalTimeoutSeconds - elapsed));
      } else {
        setIdleSeconds(elapsed);
      }
    };

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll', 'wheel'];
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [isWarningModalOpen, isScreenLocked, totalTimeoutSeconds, warningWindowSeconds, logoutSession]);

  // Inactivity tracking and countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      if (isScreenLocked) return; // When locked, stay locked

      // Sync with any cross-tab user activity
      try {
        const stored = Number(sessionStorage.getItem('last_active_timestamp') || 0);
        if (stored > lastActivityRef.current) {
          lastActivityRef.current = stored;
          setIdleSeconds(0);
          setIsWarningModalOpen(false);
          return;
        }
      } catch {}

      if (isWarningModalOpen) {
        // Warning countdown is active
        setCountdownSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            logoutSession('inactivity');
            return 0;
          }
          return prev - 1;
        });
      } else {
        // Standard idle tracking
        const elapsed = Math.floor((Date.now() - lastActivityRef.current) / 1000);
        setIdleSeconds(elapsed);

        const warningThreshold = Math.max(0, totalTimeoutSeconds - warningWindowSeconds);
        if (elapsed >= warningThreshold) {
          setIsWarningModalOpen(true);
          const remaining = Math.max(1, totalTimeoutSeconds - elapsed);
          setCountdownSeconds(remaining);
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [
    isScreenLocked,
    isWarningModalOpen,
    totalTimeoutSeconds,
    warningWindowSeconds,
    logoutSession,
  ]);

  return {
    isWarningModalOpen,
    countdownSeconds,
    warningWindowSeconds,
    isScreenLocked,
    extendSession,
    lockConsole,
    unlockConsole,
    logoutSession,
    isExtending,
  };
}
