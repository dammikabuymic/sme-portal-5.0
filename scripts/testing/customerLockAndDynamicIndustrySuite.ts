process.env.NODE_ENV = 'test';

import assert from 'node:assert';
import {
  isNonShippingIndustry,
  getIndustryServiceMode,
  isShippingLogisticsEnabled,
  isProductPricesVisible,
  getServiceFulfillmentLabels
} from '../../src/utils/industry/storefrontModeHelper';
import { syncIndustryData } from '../../src/utils/industrySync';
import { OrderCalculator } from '../../src/server/services/orderCalculator';
import { CustomerRepository } from '../../src/server/database/repositories/customerRepository';
import { mapRowToCustomerEntity } from '../../src/server/database/repositories/customerMapper';
import {
  getNeonSql,
  setNeonSql,
  isUseNeon,
  setUseNeon,
  getCachedDb,
  setCachedDb,
  readDatabase
} from '../../src/server/kernel';
import { CANONICAL_DEFAULT_TENANT_ID, resolveCanonicalTenantId } from '../../src/utils/idGenerator';
import { TestStats, runTestCase, printTestHeader, printTestSummary } from '../tests/reporterHelpers';

function createCustomerLockMockSql() {
  const customers = new Map<string, any>();
  const tenants = new Map<string, any>([
    [
      CANONICAL_DEFAULT_TENANT_ID,
      {
        id: CANONICAL_DEFAULT_TENANT_ID,
        system_uid: CANONICAL_DEFAULT_TENANT_ID,
        onboarding_status: 'COMPLETED'
      }
    ]
  ]);
  const auditLogs: any[] = [];
  const storeConfigs = new Map<string, any>();

  const sqlFn: any = async (strings: TemplateStringsArray, ...params: any[]) => {
    const query = strings.join(' ').replace(/\s+/g, ' ').trim();

    if (query.startsWith('SELECT 1 FROM information_schema.columns') || query.startsWith('ALTER TABLE customers')) {
      return [{ ok: 1 }];
    }

    if (query.includes('SELECT onboarding_status FROM tenants')) {
      const target = String(params[0] || CANONICAL_DEFAULT_TENANT_ID);
      const canonical = resolveCanonicalTenantId(target);
      const row = tenants.get(canonical) || tenants.get(target);
      return row ? [{ onboarding_status: row.onboarding_status }] : [];
    }

    if (query.includes('SELECT * FROM store_configuration') || query.includes('FROM system_configuration')) {
      const cfg = storeConfigs.get(CANONICAL_DEFAULT_TENANT_ID);
      return cfg ? [cfg] : [];
    }

    if (query.startsWith('SELECT * FROM customers WHERE id =')) {
      const id = String(params[0]);
      const row = customers.get(id);
      return row ? [{ ...row }] : [];
    }

    if (query.startsWith('SELECT * FROM customers WHERE LOWER(email) =')) {
      const email = String(params[0]).toLowerCase().trim();
      for (const row of customers.values()) {
        if (String(row.email || '').toLowerCase().trim() === email) {
          return [{ ...row }];
        }
      }
      return [];
    }

    if (query.startsWith('INSERT INTO customers')) {
      const [
        id,
        name,
        first_name,
        surname,
        email,
        phone,
        address,
        addr_home_no,
        addr_street,
        addr_line1,
        addr_line2,
        postal_code,
        wishlist,
        risk_score,
        is_blacklisted,
        mobile_locked,
        mobile_change_status,
        requested_phone,
        mobile_change_reason,
        mobile_change_requested_at,
        mobile_change_reviewed_by,
        mobile_change_reviewed_at,
        tenant_id
      ] = params;

      const row = {
        id,
        name,
        first_name,
        surname,
        email,
        phone,
        address,
        addr_home_no,
        addr_street,
        addr_line1,
        addr_line2,
        postal_code,
        wishlist,
        risk_score,
        is_blacklisted,
        mobile_locked,
        mobile_change_status,
        requested_phone,
        mobile_change_reason,
        mobile_change_requested_at,
        mobile_change_reviewed_by,
        mobile_change_reviewed_at,
        tenant_id,
        created_at: customers.get(id)?.created_at || new Date().toISOString()
      };
      customers.set(id, row);
      return [{ ...row }];
    }

    if (query.startsWith('UPDATE customers SET mobile_change_status =')) {
      const [requested_phone, mobile_change_reason, mobile_change_requested_at, id] = params;
      const row = customers.get(String(id));
      if (row) {
        row.mobile_change_status = 'pending';
        row.requested_phone = requested_phone;
        row.mobile_change_reason = mobile_change_reason;
        row.mobile_change_requested_at = mobile_change_requested_at;
      }
      return [];
    }

    if (query.startsWith('UPDATE customers SET phone =')) {
      const [
        phone,
        mobile_locked,
        mobile_change_status,
        requested_phone,
        mobile_change_reviewed_by,
        mobile_change_reviewed_at,
        id
      ] = params;
      const row = customers.get(String(id));
      if (row) {
        row.phone = phone;
        row.mobile_locked = mobile_locked;
        row.mobile_change_status = mobile_change_status;
        row.requested_phone = requested_phone;
        row.mobile_change_reviewed_by = mobile_change_reviewed_by;
        row.mobile_change_reviewed_at = mobile_change_reviewed_at;
      }
      return [];
    }

    if (query.startsWith('INSERT INTO audit_logs')) {
      auditLogs.push({ params });
      return [];
    }

    return [];
  };

  return { sqlFn, customers, auditLogs };
}

export async function runCustomerLockAndDynamicIndustrySuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  await test('Dynamic Industry Mode & Price/Shipping Helpers', () => {
    // Professional & Local Services -> non-shipping
    assert.strictEqual(isNonShippingIndustry('professional_services'), true);
    assert.strictEqual(isNonShippingIndustry('education_training'), true);
    assert.strictEqual(isNonShippingIndustry('repair_technical'), true);
    assert.strictEqual(isNonShippingIndustry('construction_home'), true);

    // Experience & Rental -> non-shipping
    assert.strictEqual(isNonShippingIndustry('salon_personal_care'), true);
    assert.strictEqual(isNonShippingIndustry('tourism_travel'), true);
    assert.strictEqual(isNonShippingIndustry('rental_equipment'), true);

    // Retail -> shipping enabled by default
    assert.strictEqual(isNonShippingIndustry('spices_condiments'), false);
    assert.strictEqual(isNonShippingIndustry('fashion_apparel'), false);

    // Modes
    assert.strictEqual(getIndustryServiceMode('professional_services'), 'facility');
    assert.strictEqual(getIndustryServiceMode('repair_technical'), 'onsite');
    assert.strictEqual(getIndustryServiceMode('tourism_travel'), 'experience');
    assert.strictEqual(getIndustryServiceMode('spices_condiments'), 'retail');

    // Explicit Admin Overrides take precedence
    assert.strictEqual(isShippingLogisticsEnabled({ industry: 'spices_condiments' }), true);
    assert.strictEqual(isShippingLogisticsEnabled({ industry: 'spices_condiments', enableShippingLogistics: false }), false);
    assert.strictEqual(isShippingLogisticsEnabled({ industry: 'professional_services' }), false);
    assert.strictEqual(isShippingLogisticsEnabled({ industry: 'professional_services', enableShippingLogistics: true }), true);

    // Price display toggle
    assert.strictEqual(isProductPricesVisible({}), true);
    assert.strictEqual(isProductPricesVisible({ showProductPrices: true }), true);
    assert.strictEqual(isProductPricesVisible({ showProductPrices: false }), false);

    // Service labels
    const expLabels = getServiceFulfillmentLabels('tourism_travel');
    assert.strictEqual(expLabels.mode, 'experience');
    assert.ok(expLabels.primaryOptionLabel.includes('Experience'));

    const onsiteLabels = getServiceFulfillmentLabels('repair_technical');
    assert.strictEqual(onsiteLabels.mode, 'onsite');
    assert.ok(onsiteLabels.primaryOptionLabel.includes('Client Location'));

    const facilityLabels = getServiceFulfillmentLabels('professional_services');
    assert.strictEqual(facilityLabels.mode, 'facility');
    assert.ok(facilityLabels.primaryOptionLabel.includes('Facility'));
  });

  await test('Industry Switch Auto-Configures Shipping/Service Modes & Preserves Price Visibility Override', () => {
    const initialDb: any = {
      config: {
        industry: 'spices_condiments',
        enableShippingLogistics: true,
        showProductPrices: false
      },
      categories: [],
      products: [],
      coupons: [],
      glossary: []
    };

    const switchedToService = syncIndustryData(initialDb, 'professional_services', { adaptContent: true });
    assert.strictEqual(switchedToService.config.enableShippingLogistics, false);
    assert.strictEqual(switchedToService.config.serviceFulfillmentMode, 'facility');
    assert.strictEqual(switchedToService.config.showProductPrices, false);

    const switchedToExperience = syncIndustryData(switchedToService, 'tourism_travel', { adaptContent: true });
    assert.strictEqual(switchedToExperience.config.enableShippingLogistics, false);
    assert.strictEqual(switchedToExperience.config.serviceFulfillmentMode, 'experience');

    const switchedBackToRetail = syncIndustryData(switchedToExperience, 'spices_condiments', { adaptContent: true });
    assert.strictEqual(switchedBackToRetail.config.enableShippingLogistics, true);
    assert.strictEqual(switchedBackToRetail.config.serviceFulfillmentMode, 'retail');
    assert.strictEqual(switchedBackToRetail.config.showProductPrices, false);

    // Same industry re-sync preserves manual admin disable of shipping
    const customDisabledRetail = syncIndustryData(
      {
        ...switchedBackToRetail,
        config: { ...switchedBackToRetail.config, enableShippingLogistics: false }
      },
      'spices_condiments',
      { adaptContent: false }
    );
    assert.strictEqual(customDisabledRetail.config.enableShippingLogistics, false);
  });

  await test('OrderCalculator Enforces Zero Shipping for Non-Shipping Industries, Disabled Logistics & Service Fulfillments', () => {
    const prevCached = getCachedDb();
    try {
      setCachedDb({
        config: { industry: 'spices_condiments', enableShippingLogistics: true },
        products: [
          {
            id: 'TEST-PROD-1',
            sku: 'SKU-1',
            name: { en: 'Cinnamon Reserve' },
            price: 2500,
            stock: 20,
            weight: 0.5
          }
        ],
        coupons: []
      } as any);

      // 1. Standard retail delivery adds Colombo shipping fee (350)
      const retailDelivery = OrderCalculator.calculateOrderTotals(
        [{ productId: 'TEST-PROD-1', quantity: 1 }],
        'Colombo',
        undefined,
        { fulfillmentType: 'delivery' }
      );
      assert.strictEqual(retailDelivery.subtotalLkr, 2500);
      assert.strictEqual(retailDelivery.shippingFeeLkr, 350);
      assert.strictEqual(retailDelivery.totalAmountLkr, 2850);

      // 2. Facility / Experience / Onsite / Pickup sets shipping fee to 0
      for (const mode of ['pickup', 'facility', 'onsite', 'experience']) {
        const res = OrderCalculator.calculateOrderTotals(
          [{ productId: 'TEST-PROD-1', quantity: 1 }],
          'Colombo',
          undefined,
          { fulfillmentType: mode }
        );
        assert.strictEqual(res.shippingFeeLkr, 0, `Expected 0 shipping for ${mode}`);
        assert.strictEqual(res.totalAmountLkr, 2500);
      }

      // 3. Admin disabled shipping in retail config sets shipping fee to 0 even with delivery
      setCachedDb({
        config: { industry: 'spices_condiments', enableShippingLogistics: false },
        products: [
          { id: 'TEST-PROD-1', sku: 'SKU-1', name: { en: 'Cinnamon Reserve' }, price: 2500, stock: 20, weight: 0.5 }
        ],
        coupons: []
      } as any);
      const adminDisabled = OrderCalculator.calculateOrderTotals(
        [{ productId: 'TEST-PROD-1', quantity: 1 }],
        'Kandy',
        undefined,
        { fulfillmentType: 'delivery' }
      );
      assert.strictEqual(adminDisabled.shippingFeeLkr, 0);

      // 4. Non-shipping industry default config sets shipping fee to 0
      setCachedDb({
        config: { industry: 'tourism_travel' },
        products: [
          { id: 'TEST-PROD-1', sku: 'SKU-1', name: { en: 'Cinnamon Reserve' }, price: 2500, stock: 20, weight: 0.5 }
        ],
        coupons: []
      } as any);
      const experienceIndustry = OrderCalculator.calculateOrderTotals(
        [{ productId: 'TEST-PROD-1', quantity: 1 }],
        'Kandy',
        undefined
      );
      assert.strictEqual(experienceIndustry.shippingFeeLkr, 0);
    } finally {
      setCachedDb(prevCached);
    }
  });

  await test('CustomerRepository Granular Profile, Mobile Lock & Admin Approval Workflow', async () => {
    const prevSql = getNeonSql();
    const prevUseNeon = isUseNeon();
    const prevCached = getCachedDb();
    const mock = createCustomerLockMockSql();

    setCachedDb({
      ...readDatabase(),
      customers: [],
      users: [],
      auditLogs: []
    });
    setUseNeon(true);
    setNeonSql(mock.sqlFn);

    try {
      // 1. Save customer with granular Sri Lanka address fields
      const created = await CustomerRepository.saveCustomer(
        {
          id: 'CUS-TEST-001',
          email: 'kasun.locktest@example.com',
          firstName: 'Kasun',
          surname: 'Perera',
          phone: '0771234567',
          addrHomeNo: 'No. 45/A',
          addrStreet: 'Temple Road',
          addrLine1: 'Kollupitiya, Colombo 03',
          addrLine2: 'Near Cargills',
          postalCode: '00300'
        },
        CANONICAL_DEFAULT_TENANT_ID
      );

      assert.strictEqual(created.firstName, 'Kasun');
      assert.strictEqual(created.surname, 'Perera');
      assert.strictEqual(created.addrHomeNo, 'No. 45/A');
      assert.strictEqual(created.addrStreet, 'Temple Road');
      assert.strictEqual(created.addrLine1, 'Kollupitiya, Colombo 03');
      assert.strictEqual(created.postalCode, '00300');
      assert.strictEqual(created.mobileLocked, true);

      // Verify relational row mapper
      const fetched = await CustomerRepository.getCustomerById('CUS-TEST-001', CANONICAL_DEFAULT_TENANT_ID);
      assert.ok(fetched);
      assert.strictEqual(fetched!.postalCode, '00300');
      assert.strictEqual(fetched!.mobileLocked, true);

      // 2. Direct attempt to overwrite locked mobile number must throw MOBILE_NUMBER_LOCKED
      let lockError: any = null;
      try {
        await CustomerRepository.saveCustomer(
          {
            id: 'CUS-TEST-001',
            email: 'kasun.locktest@example.com',
            firstName: 'Kasun',
            surname: 'Perera',
            phone: '0719998888',
            addrHomeNo: 'No. 45/A',
            addrStreet: 'Temple Road',
            addrLine1: 'Kollupitiya, Colombo 03',
            postalCode: '00300'
          },
          CANONICAL_DEFAULT_TENANT_ID
        );
      } catch (e: any) {
        lockError = e;
      }
      assert.ok(lockError, 'Expected MOBILE_NUMBER_LOCKED error');
      assert.strictEqual(lockError.code, 'MOBILE_NUMBER_LOCKED');

      // 3. Updating address without changing phone works cleanly
      const updatedAddr = await CustomerRepository.saveCustomer(
        {
          id: 'CUS-TEST-001',
          email: 'kasun.locktest@example.com',
          firstName: 'Kasun',
          surname: 'Perera',
          phone: '0771234567',
          addrHomeNo: 'Apt 9B',
          addrStreet: 'Galle Road',
          addrLine1: 'Bambalapitiya, Colombo 04',
          postalCode: '00400'
        },
        CANONICAL_DEFAULT_TENANT_ID
      );
      assert.strictEqual(updatedAddr.addrHomeNo, 'Apt 9B');
      assert.strictEqual(updatedAddr.postalCode, '00400');

      // 4. Customer submits mobile change request -> status becomes 'pending'
      const requested = await CustomerRepository.requestMobileChange(
        'CUS-TEST-001',
        '0719998888',
        'Changed SIM provider',
        CANONICAL_DEFAULT_TENANT_ID
      );
      assert.strictEqual(requested.mobileChangeStatus, 'pending');
      assert.strictEqual(requested.requestedPhone, '0719998888');
      assert.strictEqual(requested.mobileChangeReason, 'Changed SIM provider');

      // 5. Admin approves & applies requested mobile -> updates phone and re-locks
      const approvedApplied = await CustomerRepository.decideMobileChange(
        'CUS-TEST-001',
        'approve_apply',
        'admin@store.lk',
        CANONICAL_DEFAULT_TENANT_ID
      );
      assert.strictEqual(approvedApplied.phone, '0719998888');
      assert.strictEqual(approvedApplied.mobileLocked, true);
      assert.strictEqual(approvedApplied.mobileChangeStatus, 'none');

      // 6. Admin unlocks mobile edit -> customer can save new mobile -> automatically re-locks
      const unlocked = await CustomerRepository.decideMobileChange(
        'CUS-TEST-001',
        'approve_unlock',
        'admin@store.lk',
        CANONICAL_DEFAULT_TENANT_ID
      );
      assert.strictEqual(unlocked.mobileLocked, false);
      assert.strictEqual(unlocked.mobileChangeStatus, 'approved');

      const customerEditedPhone = await CustomerRepository.saveCustomer(
        {
          id: 'CUS-TEST-001',
          email: 'kasun.locktest@example.com',
          firstName: 'Kasun',
          surname: 'Perera',
          phone: '0765554444',
          addrHomeNo: 'Apt 9B',
          addrStreet: 'Galle Road',
          addrLine1: 'Bambalapitiya, Colombo 04',
          postalCode: '00400'
        },
        CANONICAL_DEFAULT_TENANT_ID,
        { relockPhoneAfterChange: true }
      );
      assert.strictEqual(customerEditedPhone.phone, '0765554444');
      assert.strictEqual(customerEditedPhone.mobileLocked, true);
      assert.strictEqual(customerEditedPhone.mobileChangeStatus, 'none');

      // Verify mapper correctly reads snake_case columns
      const mapped = mapRowToCustomerEntity({
        id: 'CUS-TEST-001',
        name: 'Kasun Perera',
        first_name: 'Kasun',
        surname: 'Perera',
        email: 'kasun.locktest@example.com',
        phone: '0765554444',
        addr_home_no: 'Apt 9B',
        addr_street: 'Galle Road',
        addr_line1: 'Bambalapitiya, Colombo 04',
        postal_code: '00400',
        mobile_locked: true,
        mobile_change_status: 'none'
      });
      assert.strictEqual(mapped.addrHomeNo, 'Apt 9B');
      assert.strictEqual(mapped.mobileLocked, true);
    } finally {
      setNeonSql(prevSql);
      setUseNeon(prevUseNeon);
      setCachedDb(prevCached);
    }
  });
}

const isDirectRun = typeof process !== 'undefined' && process.argv[1]?.includes('customerLockAndDynamicIndustrySuite');
if (isDirectRun) {
  (async () => {
    printTestHeader('CUSTOMER MOBILE LOCK, PROFILE CONSISTENCY & DYNAMIC INDUSTRY SUITE');
    const stats: TestStats = { passed: 0, failed: 0 };
    const test = (name: string, fn: () => Promise<void> | void) => runTestCase(name, fn, stats);
    await runCustomerLockAndDynamicIndustrySuite(test);
    printTestSummary(stats);
    process.exit(stats.failed > 0 ? 1 : 0);
  })();
}
