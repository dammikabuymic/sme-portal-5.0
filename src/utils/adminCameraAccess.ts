import { Config } from '../types/config.types';
import { isStaffOrAdminRole } from './rbac';

export function isAdminSessionAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const rawUser = sessionStorage.getItem('currentUser');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && typeof parsed.role === 'string') {
        if (!isStaffOrAdminRole(parsed.role)) {
          return false;
        }
      }
    }

    const isAdminFlag =
      sessionStorage.getItem('isAdminLoggedIn') === 'true' ||
      sessionStorage.getItem('isSuperAdminLoggedIn') === 'true';

    const hasAdminToken = Boolean(
      sessionStorage.getItem('csrlmpToken') ||
      sessionStorage.getItem('adminToken')
    );

    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        if (parsed?.role && isStaffOrAdminRole(parsed.role) && (isAdminFlag || hasAdminToken)) {
          return true;
        }
      } catch {
        // Ignore malformed JSON
      }
    }

    return isAdminFlag || hasAdminToken;
  } catch {
    return false;
  }
}

export function isAdminCameraEnabled(config?: Partial<Config> | null): boolean {
  return config?.enableAdminCamera === true;
}

export function canUseAdminCamera(config?: Partial<Config> | null): boolean {
  return isAdminCameraEnabled(config) && isAdminSessionAuthenticated();
}
