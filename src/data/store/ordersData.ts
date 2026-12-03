// Authoritative orders from PostgreSQL 06_sales_seed.sql
export const initialOrders: any[] = [
  {
    id: 'ORD-2607-1001',
    customerName: 'Kavindi Silva',
    customerFirstName: 'Kavindi',
    customerSurname: 'Silva',
    customerEmail: 'kavindi.silva@gmail.com',
    customerPhone: '0778123456',
    items: [
      { productId: 'PRD-SPIC-0001', title: 'Organic Ceylon Alba Cinnamon', price: 2450, quantity: 1, totalPrice: 2450, weightKg: 0.1 }
    ],
    total: 2800,
    status: 'DELIVERED',
    fulfillment_status: 'delivered',
    payment_status: 'PAID',
    shippingAddress: 'No. 32, Flower Road, Colombo 07',
    district: 'Colombo',
    courier: 'Pronto Lanka Courier Service',
    trackingNumber: 'PRN-882190',
    paymentMethod: 'payhere',
    shippingFee: 350,
    tenantId: 'TNT-DEF-001',
    createdAt: '2026-07-10T12:00:00.000Z'
  },
  {
    id: 'ORD-2607-1002',
    customerName: 'Nimal Perera',
    customerFirstName: 'Nimal',
    customerSurname: 'Perera',
    customerEmail: 'nimal.perera@yahoo.com',
    customerPhone: '0714987654',
    items: [
      { productId: 'PRD-SPIC-0002', title: 'Organic Ceylon Whole Black Pepper 100g', price: 850, quantity: 2, totalPrice: 1700, weightKg: 0.1 }
    ],
    total: 1880,
    status: 'CONFIRMED',
    fulfillment_status: 'accepted',
    payment_status: 'PENDING',
    shippingAddress: '45/B, Kandy Road, Kadawatha, Gampaha',
    district: 'Gampaha',
    courier: 'Domex Express Delivery',
    trackingNumber: 'DMX-331092',
    paymentMethod: 'cod',
    shippingFee: 350,
    tenantId: 'TNT-DEF-001',
    createdAt: '2026-07-11T09:30:00.000Z'
  }
];

// Retained strictly for legacy fixture testing and validation harnesses
export const LEGACY_ORDERS_FIXTURE: any[] = [
  {
    id: 'ORD-2607-1014',
    customerName: 'Thilini Alwis',
    customerFirstName: 'Thilini',
    customerSurname: 'Alwis',
    customerEmail: 'thilini@example.com',
    customerPhone: '0769988776',
    items: [
      { productId: 'PRD-SPIC-0001', name: { en: 'Whole Organic Cardamom Pods' }, price: 4250, quantity: 1 },
      { productId: 'PRD-SPIC-0002', name: { en: 'Organic Pure Moringa Powder' }, price: 1950, quantity: 1 }
    ],
    total: 6550,
    status: 'processing',
    fulfillment_status: 'processing',
    shippingAddress: '55, Main Street, Kurunegala, 60000',
    addrHomeNo: 'No. 55',
    addrStreet: 'Main Street',
    addrLine1: 'Kurunegala Town',
    addrLine2: 'North Western Province',
    postalCode: '60000',
    district: 'Islandwide Flat-Rate',
    createdAt: '2026-07-10T15:22:00Z',
    paymentMethod: 'bank_transfer',
    shippingFee: 350
  },
  {
    id: 'ORD-2607-1015',
    customerName: 'Bhanuka Rajapaksa',
    customerFirstName: 'Bhanuka',
    customerSurname: 'Rajapaksa',
    customerEmail: 'bhanuka@example.com',
    customerPhone: '0718877665',
    items: [
      { productId: 'PRD-SPIC-0002', name: { en: 'Organic Turmeric Powder (Curcumin)' }, price: 1450, quantity: 2 },
      { productId: 'PRD-SPIC-0001', name: { en: 'Premium Ceylon Cinnamon Quills (Alba)' }, price: 3450, quantity: 1 }
    ],
    total: 5400,
    status: 'processing',
    fulfillment_status: 'processing',
    payment_status: 'verified',
    shippingAddress: '77, Lake Road, Gampaha, 11000',
    addrHomeNo: 'Apt 3B',
    addrStreet: 'Lake Road',
    addrLine1: 'Gampaha',
    addrLine2: 'Western Province',
    postalCode: '11000',
    district: 'Islandwide Flat-Rate',
    createdAt: '2026-07-10T09:10:00Z',
    paymentMethod: 'card',
    shippingFee: 350
  },
  {
    id: 'ORD-2607-1007',
    customerName: 'Mahela Jayawardene',
    customerFirstName: 'Mahela',
    customerSurname: 'Jayawardene',
    customerEmail: 'mahela@example.com',
    customerPhone: '0779876543',
    items: [
      { productId: 'PRD-SPIC-0001', name: { en: 'Premium Ceylon Cinnamon Quills (Alba)' }, price: 3450, quantity: 1 }
    ],
    total: 3800,
    status: 'processing',
    fulfillment_status: 'on_delivery',
    shippingAddress: '42, Flower Road, Colombo 07, 00700',
    addrHomeNo: '42',
    addrStreet: 'Flower Road',
    addrLine1: 'Cinnamon Gardens, Colombo 07',
    addrLine2: '',
    postalCode: '00700',
    district: 'Islandwide Flat-Rate',
    courier: 'Domex',
    trackingNumber: 'DX-112233-LK',
    createdAt: '2026-07-09T08:30:00Z',
    paymentMethod: 'cod',
    shippingFee: 350
  },
  {
    id: 'ORD-2607-1016',
    customerName: 'Kumar Sangakkara',
    customerFirstName: 'Kumar',
    customerSurname: 'Sangakkara',
    customerEmail: 'kumar@example.com',
    customerPhone: '0773322110',
    items: [
      { productId: 'PRD-SPIC-0001', name: { en: 'Whole Organic Cardamom Pods' }, price: 4250, quantity: 2 }
    ],
    total: 8850,
    status: 'processing',
    fulfillment_status: 'on_delivery',
    payment_status: 'verified',
    shippingAddress: '15, Richmond Hill, Galle, 80000',
    addrHomeNo: '15',
    addrStreet: 'Richmond Hill Road',
    addrLine1: 'Richmond Hill',
    addrLine2: 'Galle',
    postalCode: '80000',
    district: 'Islandwide Flat-Rate',
    courier: 'Pronto',
    trackingNumber: 'PR-889900-LK',
    createdAt: '2026-07-08T16:20:00Z',
    paymentMethod: 'card',
    shippingFee: 350
  },
  {
    id: 'ORD-2607-1008',
    customerName: 'Saman Perera',
    customerFirstName: 'Saman',
    customerSurname: 'Perera',
    customerEmail: 'saman@example.com',
    customerPhone: '0771122334',
    items: [
      { productId: 'PRD-SPIC-0002', name: { en: 'Organic Pure Moringa Powder' }, price: 1950, quantity: 1 }
    ],
    total: 2300,
    status: 'delivered',
    fulfillment_status: 'delivered',
    payment_status: 'verified',
    shippingAddress: '128, Kandy Road, Kiribathgoda, 11600',
    addrHomeNo: '128',
    addrStreet: 'Kandy Road',
    addrLine1: 'Kiribathgoda',
    addrLine2: 'Kelaniya',
    postalCode: '11600',
    district: 'Islandwide Flat-Rate',
    courier: 'Domex',
    trackingNumber: 'DX-114455-LK',
    createdAt: '2026-07-08T11:45:00Z',
    paymentMethod: 'card',
    shippingFee: 350
  }
];
