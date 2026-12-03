import { AnnouncementBanner } from '../../types';

export const initialAnnouncements: AnnouncementBanner[] = [
  {
    id: 'PEV-HRV-001',
    customId: 'SEASONAL-HARVEST-2026',
    title: {
      en: 'Seasonal Harvest Celebration',
      si: 'අස්වැන්න සමරන සමය',
      ta: 'அறுவடைத் திருவிழா சலுகை'
    },
    subtitle: {
      en: 'Fresh Ceylon Spices & Single-Estate Teas'
    },
    message: {
      en: 'Use code HARVEST20 at checkout for 20% off new seasonal arrivals.'
    },
    badge: {
      en: 'LIMITED TIME'
    },
    couponCode: 'HARVEST20',
    promoterId: 'PRM-SAHN-001',
    isActive: true,
    targetPage: 'home',
    tenantId: 'TNT-DEF-001'
  },
  {
    id: 'PEV-CEYL-001',
    customId: 'PROMO-CEYLON15-BANNER',
    title: {
      en: 'Special Offer: 15% discount on Certified Organic Ceylon Spices with code CEYLON15!',
      si: 'විශේෂ දීමනාව: CEYLON15 කේතය සමඟ සහතික කළ කාබනික කුළුබඩු සඳහා 15% ක වට්ටමක්!',
      ta: 'சிறப்பு சலுகை: CEYLON15 குறியீட்டுடன் ஆர்கானிக் மசாலாப் பொருட்களுக்கு 15% தள்ளுபடி!'
    },
    message: {
      en: 'Special Offer: 15% discount on Certified Organic Ceylon Spices with code CEYLON15!',
      si: 'විශේෂ දීමනාව: CEYLON15 කේතය සමඟ සහතික කළ කාබනික කුළුබඩු සඳහා 15% ක වට්ටමක්!',
      ta: 'சிறப்பு சலுகை: CEYLON15 குறியீட்டுடன் ஆர்கானிக் மசாலாப் பொருட்களுக்கு 15% தள்ளுபடி!'
    },
    badge: {
      en: 'SPECIAL OFFER',
      si: 'විශේෂ දීමනාව',
      ta: 'சிறப்பு சலுகை'
    },
    isActive: false,
    targetPage: 'home',
    linkUrl: '/category/spices'
  },
  {
    id: 'PEV-FAST-002',
    customId: 'PROMO-FASTSHIP-BANNER',
    title: {
      en: 'Prompt Delivery: 1-3 business days across all 25 districts in Sri Lanka.',
      si: 'ක්ෂණික බෙදාහැරීම: ශ්‍රී ලංකාවේ සියලුම දිස්ත්‍රික්ක 25 පුරා දින 1-3ක් ඇතුළත.',
      ta: 'விரைவான விநியோகம்: இலங்கையின் அனைத்து 25 மாவட்டங்களுக்கும் 1-3 வேலை நாட்களில்.'
    },
    message: {
      en: 'Prompt Delivery: 1-3 business days across all 25 districts in Sri Lanka.',
      si: 'ක්ෂණික බෙදාහැරීම: ශ්‍රී ලංකාවේ සියලුම දිස්ත්‍රික්ක 25 පුරා දින 1-3ක් ඇතුළත.',
      ta: 'விரைவான விநியோகம்: இலங்கையின் அனைத்து 25 மாவட்டங்களுக்கும் 1-3 வேலை நாட்களில்.'
    },
    badge: {
      en: 'FAST SHIPPING',
      si: 'වේගවත් ප්‍රවාහනය',
      ta: 'வேகமான விநியோகம்'
    },
    isActive: false,
    targetPage: 'home',
    linkUrl: '/delivery'
  }
];
