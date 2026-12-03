import { StoreDatabase } from "../../types";
import { initialCategories } from "./categoriesData";
import { initialProducts } from "./productsData";
import { initialConfig } from "./configData";
import { initialOrders } from "./ordersData";
import { initialCustomers } from "./customersData";
import { initialReferralPromoters } from "./promotersData";
import { initialCoupons } from "./couponsData";
import { initialAnnouncements } from "./announcementsData";

export const INITIAL_DATABASE: StoreDatabase = {
  categories: initialCategories,
  products: initialProducts,
  config: initialConfig,
  districts: [
    { id: 'DST-WP-CMB-01', name: { en: 'Colombo', si: 'කොළඹ', ta: 'கொழும்பு' }, province: 'Western', deliveryFee: 350, deliveryCharge: 350, deliveryTime: '1-2 Days', estimatedDays: '1-2 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-WP-GMP-02', name: { en: 'Gampaha', si: 'ගම්පහ', ta: 'கம்பஹா' }, province: 'Western', deliveryFee: 350, deliveryCharge: 350, deliveryTime: '1-3 Days', estimatedDays: '1-3 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-WP-KLT-03', name: { en: 'Kalutara', si: 'කළුතර', ta: 'களுத்துறை' }, province: 'Western', deliveryFee: 400, deliveryCharge: 400, deliveryTime: '2-3 Days', estimatedDays: '2-3 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-CP-KND-04', name: { en: 'Kandy', si: 'මහනුවර', ta: 'கண்டி' }, province: 'Central', deliveryFee: 450, deliveryCharge: 450, deliveryTime: '2-4 Days', estimatedDays: '2-4 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-CP-MTL-05', name: { en: 'Matale', si: 'මාතලේ', ta: 'மாத்தளை' }, province: 'Central', deliveryFee: 480, deliveryCharge: 480, deliveryTime: '2-4 Days', estimatedDays: '2-4 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-CP-NWE-06', name: { en: 'Nuwara Eliya', si: 'නුවරඑළිය', ta: 'நுவரெலியா' }, province: 'Central', deliveryFee: 500, deliveryCharge: 500, deliveryTime: '3-4 Days', estimatedDays: '3-4 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-SG-GAL-07', name: { en: 'Galle', si: 'ගාල්ල', ta: 'காலி' }, province: 'Southern', deliveryFee: 450, deliveryCharge: 450, deliveryTime: '2-3 Days', estimatedDays: '2-3 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-SG-MTR-08', name: { en: 'Matara', si: 'මාතර', ta: 'மாத்தறை' }, province: 'Southern', deliveryFee: 480, deliveryCharge: 480, deliveryTime: '2-4 Days', estimatedDays: '2-4 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-SG-HMB-09', name: { en: 'Hambantota', si: 'හම්බන්තොට', ta: 'அம்பாந்தோட்டை' }, province: 'Southern', deliveryFee: 520, deliveryCharge: 520, deliveryTime: '3-5 Days', estimatedDays: '3-5 Days', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'DST-NP-JFN-10', name: { en: 'Jaffna', si: 'යාපනය', ta: 'யாழ்ப்பாணம்' }, province: 'Northern', deliveryFee: 580, deliveryCharge: 580, deliveryTime: '3-5 Days', estimatedDays: '3-5 Days', isActive: true, tenantId: 'TNT-DEF-001' }
  ],
  couriers: [
    { id: 'CRR-PRN-001', name: 'Pronto Lanka Courier Service', trackingUrl: 'https://prontolanka.lk/track/{tracking_number}', baseRate: 350, firstKgRate: 350, additionalKgRate: 150, phone: '011 234 5678', hotline: '011 234 5670', website: 'https://prontolanka.lk', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'CRR-DMX-002', name: 'Domex Express Delivery', trackingUrl: 'https://domex.lk/tracking/{tracking_number}', baseRate: 380, firstKgRate: 380, additionalKgRate: 160, phone: '011 770 0700', hotline: '1330', website: 'https://domex.lk', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'CRR-KMB-003', name: 'Koombiyo Delivery Network', trackingUrl: 'https://koombiyodelivery.lk/track/{tracking_number}', baseRate: 320, firstKgRate: 320, additionalKgRate: 140, phone: '011 445 5667', hotline: '011 445 5600', website: 'https://koombiyodelivery.lk', isActive: true, tenantId: 'TNT-DEF-001' }
  ],
  staff: [
    { id: 'STF-ADM-0001', name: 'Admin Ceylon Organics', email: 'admin@ceylonorganics.lk', role: 'MerchantAdmin', phone: '0771234567', active: true, tenantId: 'TNT-DEF-001' },
    { id: 'STF-MGR-0002', name: 'Store Operations Manager', email: 'manager@ceylonorganics.lk', role: 'Staff', phone: '0719876543', active: true, tenantId: 'TNT-DEF-001' }
  ],
  pickupLocations: [
    { id: 'PCK-CMB-001', name: 'Ceylon Organics Flagship Store', address: '120, Galle Road, Colombo 03', city: 'Colombo', phone: '0119876543', hours: 'Mon-Sat 9:00 AM - 7:00 PM', isActive: true, tenantId: 'TNT-DEF-001' },
    { id: 'PCK-KND-002', name: 'Ceylon Organics Kandy Depot', address: '45, Dalada Veediya, Kandy', city: 'Kandy', phone: '0812234567', hours: 'Mon-Sat 9:00 AM - 6:00 PM', isActive: true, tenantId: 'TNT-DEF-001' }
  ],
  auditLogs: [
    { id: 'AUD-SEED-0001', user: 'Platform Super Administrator', action: 'DATABASE_SEED_INITIALIZED', details: 'Initial authoritative schema and seed records loaded across all domain modules.', timestamp: '2026-10-16T12:00:00Z', tenantId: 'TNT-SYS-001' },
    { id: 'AUD-INIT-0002', user: 'Store Owner Admin', action: 'STORE_INITIALIZED', details: 'Ceylon Organics (Pvt) Ltd initialized under pro tier plan.', timestamp: '2026-10-16T12:05:00Z', tenantId: 'TNT-DEF-001' }
  ],
  glossary: [
    {
      id: 'GLS-STND-001',
      term: 'Alba Cinnamon Grade',
      definition: {
        en: 'Ultra-thin hand-rolled true Ceylon cinnamon quills (6mm diameter) with sweet aroma and trace coumarin.',
        si: 'සැබෑ ලංකා ඇල්බා කුරුඳු ශ්‍රේණිය.',
        ta: 'உயர்தர அல்ப சிலோன் இலவங்கப்பட்டை தரம்.'
      },
      category: 'Standards'
    },
    {
      id: 'GLS-CERT-002',
      term: 'USDA & EU Organic Certified',
      definition: {
        en: 'Cultivated without synthetic pesticides or chemical fertilizers under certified regenerative farming.',
        si: 'සහතික කළ කාබනික වගා ප්‍රමිතිය.',
        ta: 'சான்றளிக்கப்பட்ட இயற்கை வேளாண்மை முறை.'
      },
      category: 'Certification'
    }
  ],
  coupons: initialCoupons,
  announcements: initialAnnouncements,
  referralPromoters: initialReferralPromoters,
  referralTracking: [
    {
      id: 'TRK-2607-0001',
      promoterId: 'PRM-SAHN-001',
      customerId: 'CST-CMB-0001',
      customerName: 'Kavindi Silva',
      orderId: 'ORD-2607-1001',
      orderNo: '1001',
      orderTotal: 2800.0,
      couponCode: 'SAHAN10',
      commissionAmount: 280.0,
      status: 'PENDING'
    },
    {
      id: 'TRK-2607-0002',
      promoterId: 'PRM-PRAD-003',
      customerId: 'CST-GMP-0002',
      customerName: 'Nimal Perera',
      orderId: 'ORD-2607-1002',
      orderNo: '1002',
      orderTotal: 1880.0,
      couponCode: 'PRADEEP15',
      commissionAmount: 282.0,
      status: 'PAID'
    }
  ],
  orders: initialOrders,
  customers: initialCustomers,
  inquiries: [],
  returnRequests: []
};
