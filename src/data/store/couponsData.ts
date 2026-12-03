import { Coupon } from '../../types';

export const initialCoupons: Coupon[] = [
  {
    id: 'CPN-WLC-001',
    customId: 'WELCOME-10',
    code: 'ORGANIC10',
    name: {
      en: 'Organic Welcoming 10% Off',
      si: 'කාබනික පිළිගැනීමේ 10% වට්ටම',
      ta: 'ஆர்கானிக் வரவேற்பு 10% தள்ளுபடி'
    },
    description: {
      en: '10% discount on all certified organic groceries',
      si: 'සියලුම සහතික කළ කාබනික සිල්ලර බඩු සඳහා 10% වට්ටමක්',
      ta: 'அனைத்து ஆர்கானிக் மளிகைப் பொருட்களுக்கும் 10% தள்ளுபடி'
    },
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 1500,
    maxDiscountValue: 1000,
    usageLimit: 100,
    usedCount: 24,
    isActive: true,
    expiresAt: '2026-12-31'
  },
  {
    id: 'CPN-HRT-002',
    customId: 'HERITAGE-15',
    code: 'CEYLON15',
    name: {
      en: 'Ceylon Heritage 15% Off',
      si: 'ලංකා උරුමය 15% වට්ටම',
      ta: 'சிலோன் பாரம்பரியம் 15% தள்ளுபடி'
    },
    description: {
      en: 'Special 15% discount on authentic Ceylon spices & teas',
      si: 'දේශීය ලාංකික කුළුබඩු සහ තේ සඳහා 15% ක විශේෂ වට්ටමක්',
      ta: 'பாரம்பரிய சிலோன் மசாலா மற்றும் தேயிலைக்கு 15% தள்ளுபடி'
    },
    discountType: 'percentage',
    discountValue: 15,
    minOrderValue: 2500,
    maxDiscountValue: 1500,
    usageLimit: 50,
    usedCount: 18,
    isActive: true,
    expiresAt: '2026-12-31'
  },
  {
    id: 'CPN-HRV-003',
    customId: 'HARVEST-20',
    code: 'HARVEST20',
    name: {
      en: 'Harvest Season 20% Off',
      si: 'අස්වනු සමය 20% වට්ටම',
      ta: 'அறுவடைக்கால 20% தள்ளுபடி'
    },
    description: {
      en: '20% off on fresh produce harvest orders over LKR 3000',
      si: 'රු. 3000 ට වැඩි නැවුම් අස්වනු ඇණවුම් සඳහා 20% ක වට්ටමක්',
      ta: 'ரூ. 3000 க்கு மேற்பட்ட புதிய விளைச்சல் ஆர்டர்களுக்கு 20% தள்ளுபடி'
    },
    discountType: 'percentage',
    discountValue: 20,
    minOrderValue: 3000,
    maxDiscountValue: 2000,
    usageLimit: 75,
    usedCount: 32,
    isActive: true,
    expiresAt: '2026-12-31'
  },
  {
    id: 'CPN-FSH-004',
    customId: 'FREESHIP-2K',
    code: 'FREESHIP',
    name: {
      en: 'Free Islandwide Delivery',
      si: 'දිවයින පුරා නොමිලේ බෙදාහැරීම',
      ta: 'தீவு முழுவதும் இலவச விநியோகம்'
    },
    description: {
      en: 'LKR 350 shipping waiver on orders over LKR 2000',
      si: 'රු. 2000 ට වැඩි ඇණවුම් සඳහා රු. 350 ප්‍රවාහන ගාස්තුව නිදහස්',
      ta: 'ரூ. 2000 க்கு மேற்பட்ட ஆர்டர்களுக்கு ரூ. 350 விநியோக கட்டண தள்ளுபடி'
    },
    discountType: 'fixed',
    discountValue: 350,
    minOrderValue: 2000,
    usageLimit: 200,
    usedCount: 65,
    isActive: true,
    expiresAt: '2026-12-31'
  }
];
