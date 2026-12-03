import { Coupon, ReferralPromoter, AnnouncementBanner } from '../types';
import { getAuthHeaders } from './catalogService';

export class PromotionService {
  static async saveCoupon(coupon: Partial<Coupon>, isEdit: boolean = false): Promise<Coupon> {
    const headers = getAuthHeaders();
    const res = isEdit && coupon.id
      ? await fetch(`/api/v1/coupons/${encodeURIComponent(coupon.id)}`, {
          method: 'PUT',
          headers,
          credentials: 'include',
          body: JSON.stringify(coupon)
        })
      : await fetch('/api/v1/coupons', {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify(coupon)
        });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to save coupon: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.coupon;
  }

  static async deleteCoupon(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/coupons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete coupon: HTTP ${res.status}`);
    }
    return true;
  }

  static async savePromoter(promoter: Partial<ReferralPromoter>, isEdit: boolean = false): Promise<ReferralPromoter> {
    const headers = getAuthHeaders();
    const res = isEdit && promoter.id
      ? await fetch(`/api/v1/promoters/${encodeURIComponent(promoter.id)}`, {
          method: 'PUT',
          headers,
          credentials: 'include',
          body: JSON.stringify(promoter)
        })
      : await fetch('/api/v1/promoters', {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify(promoter)
        });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to save promoter: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.promoter;
  }

  static async deletePromoter(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/promoters/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete promoter: HTTP ${res.status}`);
    }
    return true;
  }

  static async savePromotionEvent(event: Partial<AnnouncementBanner>, isEdit: boolean = false): Promise<AnnouncementBanner> {
    const headers = getAuthHeaders();
    const res = isEdit && event.id
      ? await fetch(`/api/v1/promotion-events/${encodeURIComponent(event.id)}`, {
          method: 'PUT',
          headers,
          credentials: 'include',
          body: JSON.stringify(event)
        })
      : await fetch('/api/v1/promotion-events', {
          method: 'POST',
          headers,
          credentials: 'include',
          body: JSON.stringify(event)
        });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to save promotion event: HTTP ${res.status}`);
    }

    const data = await res.json();
    return data.promotionEvent;
  }

  static async deletePromotionEvent(id: string): Promise<boolean> {
    const res = await fetch(`/api/v1/promotion-events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete promotion event: HTTP ${res.status}`);
    }
    return true;
  }
}
