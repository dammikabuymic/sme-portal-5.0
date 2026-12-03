import { Order } from '../types';

export const getBusinessName = (titleVal: any, activeLanguage: string) => {
  if (!titleVal) return "Storefront";
  if (typeof titleVal === "string") return titleVal;
  return titleVal[activeLanguage] || titleVal["en"] || "Storefront";
};

export const getCourierTrackingUrl = (courierName: string, trackingNo: string) => {
  if (!trackingNo) return null;
  const name = courierName.toLowerCase();
  if (name.includes('domex')) return `https://domex.lk/tracking.php?tracking_no=${encodeURIComponent(trackingNo)}`;
  if (name.includes('koombiyo')) return `https://koombiyodelivery.lk/tracking?trackid=${encodeURIComponent(trackingNo)}`;
  if (name.includes('grasshopper')) return `https://grasshoppers.lk/tracking?tracking_no=${encodeURIComponent(trackingNo)}`;
  if (name.includes('pronto')) return `https://prontolanka.lk/`;
  return `https://www.google.com/search?q=${encodeURIComponent(courierName + ' tracking ' + trackingNo)}`;
};

/**
 * Timezone-safe local date string format 'YYYY-MM-DD' without unintended UTC day shift.
 * Ideal for HTML5 date inputs (<input type="date">).
 */
export const getLocalDateString = (input?: Date | string | number): string => {
  if (!input) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const d = new Date(input);
  if (isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

