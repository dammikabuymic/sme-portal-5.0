// Authoritative promoters from PostgreSQL 07_promotion_seed.sql
export const initialReferralPromoters: any[] = [
  {
    id: 'PRM-SAHN-001',
    customId: 'AFF-SAHAN-10',
    name: 'Sahan Silva',
    firstName: 'Sahan',
    lastName: 'Silva',
    email: 'sahan@gmail.com',
    mobileNo: '0771234567',
    referralCode: 'SAHAN10',
    commissionRate: 10.0,
    totalEarnings: 450.0,
    isActive: true,
    tenantId: 'TNT-DEF-001',
    createdAt: '2026-07-01T08:00:00.000Z'
  },
  {
    id: 'PRM-DILI-002',
    customId: 'AFF-DILINI-12',
    name: 'Dilini Perera',
    firstName: 'Dilini',
    lastName: 'Perera',
    email: 'dilini@gmail.com',
    mobileNo: '0719876543',
    referralCode: 'DILINI12',
    commissionRate: 12.0,
    totalEarnings: 0.0,
    isActive: true,
    tenantId: 'TNT-DEF-001',
    createdAt: '2026-07-01T08:00:00.000Z'
  },
  {
    id: 'PRM-PRAD-003',
    customId: 'AFF-PRADEEP-15',
    name: 'Pradeep Fernando',
    firstName: 'Pradeep',
    lastName: 'Fernando',
    email: 'pradeep@gmail.com',
    mobileNo: '0751122334',
    referralCode: 'PRADEEP15',
    commissionRate: 15.0,
    totalEarnings: 1200.0,
    isActive: true,
    tenantId: 'TNT-DEF-001',
    createdAt: '2026-07-01T08:00:00.000Z'
  }
];
