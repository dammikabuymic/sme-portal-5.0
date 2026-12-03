import { Migration } from '../migrations';
import { createMigration029Utils, type ExactIdOverridesMap } from './029-helpers/shared';
import { runPhase1Tenants } from './029-helpers/phase1Tenants';
import { runPhase2CoreIds } from './029-helpers/phase2CoreIds';
import { runPhase2AuxIds } from './029-helpers/phase2AuxIds';
import { runPhase2MiscAndPhase3Templates } from './029-helpers/phase2MiscAndPhase3Templates';
import { runPhase4ForeignKeys } from './029-helpers/phase4ForeignKeys';

/**
 * Migration 029: Standardized Domain-Logical Table IDs & Full Foreign Key Re-binding
 */
const EXACT_ID_OVERRIDES: ExactIdOverridesMap = {
  users: new Map<string, string>([
    ['usr-superadmin', 'USR-SYS-0001'],
    ['USR-00000000-0000-4000-8000-000000000001', 'USR-SYS-0001'],
    ['usr-merchant-admin', 'USR-ADM-0002'],
    ['USR-00000000-0000-4000-8000-000000000002', 'USR-ADM-0002'],
    ['usr-staff-manager', 'USR-STF-0003'],
    ['USR-00000000-0000-4000-8000-000000000003', 'USR-STF-0003'],
    ['usr-cust-anura', 'USR-CST-0004'],
    ['USR-00000000-0000-4000-8000-000000000004', 'USR-CST-0004']
  ]),
  staff: new Map<string, string>([
    ['STF-00000000-0000-4000-8000-000000000001', 'STF-ADM-0001'],
    ['STF-00000000-0000-4000-8000-000000000002', 'STF-MGR-0002']
  ]),
  districts: new Map<string, string>([
    ['DST-00000000-0000-4000-8000-000000000001', 'DST-WP-CMB-01'],
    ['DST-00000000-0000-4000-8000-000000000002', 'DST-WP-GMP-02'],
    ['DST-00000000-0000-4000-8000-000000000003', 'DST-WP-KLT-03'],
    ['DST-00000000-0000-4000-8000-000000000004', 'DST-CP-KND-04'],
    ['DST-00000000-0000-4000-8000-000000000005', 'DST-CP-MTL-05'],
    ['DST-00000000-0000-4000-8000-000000000006', 'DST-CP-NWE-06'],
    ['DST-00000000-0000-4000-8000-000000000007', 'DST-SG-GAL-07'],
    ['DST-00000000-0000-4000-8000-000000000008', 'DST-SG-MTR-08'],
    ['DST-00000000-0000-4000-8000-000000000009', 'DST-SG-HMB-09'],
    ['DST-00000000-0000-4000-8000-000000000010', 'DST-NP-JFN-10']
  ]),
  couriers: new Map<string, string>([
    ['CRR-00000000-0000-4000-8000-000000000001', 'CRR-PRN-001'],
    ['CRR-00000000-0000-4000-8000-000000000002', 'CRR-DMX-002'],
    ['CRR-00000000-0000-4000-8000-000000000003', 'CRR-KMB-003']
  ]),
  pickup_locations: new Map<string, string>([
    ['PCK-00000000-0000-4000-8000-000000000001', 'PCK-CMB-001'],
    ['PCK-00000000-0000-4000-8000-000000000002', 'PCK-KND-002']
  ]),
  categories: new Map<string, string>([
    ['cat-spices', 'CAT-SPIC-001'],
    ['CAT-00000000-0000-4000-8000-000000000001', 'CAT-SPIC-001'],
    ['cat-tea', 'CAT-TEAS-002'],
    ['CAT-00000000-0000-4000-8000-000000000002', 'CAT-TEAS-002'],
    ['cat-coconut', 'CAT-COCO-003'],
    ['CAT-00000000-0000-4000-8000-000000000003', 'CAT-COCO-003']
  ]),
  products: new Map<string, string>([
    ['prod-cinnamon', 'PRD-SPIC-0001'],
    ['PRD-00000000-0000-4000-8000-000000000001', 'PRD-SPIC-0001'],
    ['prod-pepper', 'PRD-SPIC-0002'],
    ['PRD-00000000-0000-4000-8000-000000000002', 'PRD-SPIC-0002'],
    ['prod-tea-bop', 'PRD-TEAS-0003'],
    ['PRD-00000000-0000-4000-8000-000000000003', 'PRD-TEAS-0003'],
    ['prod-coconut-oil', 'PRD-COCO-0004'],
    ['PRD-00000000-0000-4000-8000-000000000004', 'PRD-COCO-0004']
  ]),
  customers: new Map<string, string>([
    ['CST-00000000-0000-4000-8000-000000000001', 'CST-CMB-0001'],
    ['CST-00000000-0000-4000-8000-000000000002', 'CST-GMP-0002'],
    ['CST-00000000-0000-4000-8000-000000000003', 'CST-MTR-0003'],
    ['usr-cust-anura', 'CST-CMB-0004'],
    ['CST-00000000-0000-4000-8000-000000000004', 'CST-CMB-0004']
  ]),
  orders: new Map<string, string>([
    ['ORD-00000000-0000-4000-8000-000000001001', 'ORD-2607-1001'],
    ['ORD-00000000-0000-4000-8000-000000001002', 'ORD-2607-1002']
  ]),
  coupons: new Map<string, string>([
    ['CPN-00000000-0000-4000-8000-000000000001', 'CPN-WLC-001'],
    ['CPN-00000000-0000-4000-8000-000000000002', 'CPN-HRT-002'],
    ['CPN-00000000-0000-4000-8000-000000000003', 'CPN-HRV-003'],
    ['CPN-00000000-0000-4000-8000-000000000004', 'CPN-FSH-004']
  ]),
  referral_promoters: new Map<string, string>([
    ['PRM-00000000-0000-4000-8000-000000000001', 'PRM-SAHN-001'],
    ['PRM-00000000-0000-4000-8000-000000000002', 'PRM-DILI-002'],
    ['PRM-00000000-0000-4000-8000-000000000003', 'PRM-PRAD-003']
  ]),
  promotion_events: new Map<string, string>([
    ['PEV-00000000-0000-4000-8000-000000000001', 'PEV-HRV-001']
  ]),
  referral_tracking: new Map<string, string>([
    ['TRK-00000000-0000-4000-8000-000000000001', 'TRK-2607-0001'],
    ['TRK-00000000-0000-4000-8000-000000000002', 'TRK-2607-0002']
  ])
};

export const migration029ReformatLogicalTableIdsAndRebindFks: Migration = {
  version: '029',
  name: 'reformat_logical_table_ids_and_rebind_fks',
  up: async (sql: any) => {
    console.log('[Migration 029] Reformatting database primary/system IDs to logical domain codes & binding Foreign Keys...');
    const utils = createMigration029Utils(sql);

    const hasTenants = await runPhase1Tenants(sql, utils);
    await runPhase2CoreIds(sql, utils, EXACT_ID_OVERRIDES);
    await runPhase2AuxIds(sql, utils, EXACT_ID_OVERRIDES);
    await runPhase2MiscAndPhase3Templates(sql, utils);
    await runPhase4ForeignKeys(sql, utils, hasTenants);

    console.log('[Migration 029] Completed logical ID standardization, seed remigration, and Foreign Key binding.');
  }
};
