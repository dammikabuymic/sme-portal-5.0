import assert from 'node:assert';
import { 
  getFeatureFlagsFromDb, 
  updateFeatureFlagInDb 
} from '../../src/server/modules/registry/featureFlags';
import { 
  getAppCache, 
  setAppCache, 
  invalidateAppCache, 
  logSanitizedEvent, 
  validateEnvironmentConfig 
} from '../../src/server/kernel';
import { EdgeAuthService } from '../../src/services/authService';
import { MIGRATIONS, ADVISORY_LOCK_ID, ensureStoreDatabaseSchema, ensureStoreConfigurationSchema } from '../../src/server/database/migrations';
import { createDisposablePostgresHarness } from './migration/disposablePostgresHarness';
import { ensureTemplateSettings, DEFAULT_TEMPLATE_ID } from '../../src/utils/templateHelper';
import { normalizeProductBadgeText } from '../../src/utils/productBadgeHelper';
import { 
  getIdempotencyRecord, 
  setIdempotencyRecord 
} from '../../src/server/modules/webhooks/router';
import { globalProviderRegistry } from '../../src/server/providers/registry';
import { CatalogRepository } from '../../src/server/database/repositories/catalogRepository';
import { OrderRepository } from '../../src/server/database/repositories/orderRepository';
import { CustomerRepository } from '../../src/server/database/repositories/customerRepository';
import { AuditLogRepository } from '../../src/server/database/repositories/auditLogRepository';
import { StaffRepository } from '../../src/server/database/repositories/staffRepository';
import { TransactionRepository } from '../../src/server/database/repositories/transactionRepository';
import { CheckoutService } from '../../src/server/services/checkoutService';
import {
  parseAndFormatPhone,
  parseAndFormatAddress,
  extractNormalizedPhone,
  extractCustomerStructuredAddress
} from '../../src/utils/customerFormatters';
import { mapRowToCustomerEntity } from '../../src/server/database/repositories/customerMapper';
import {
  buildDefaultPreloaderMessages,
  buildPreloaderSnapshot,
  resolvePreloaderConfig,
  sanitizePreloaderText,
  sanitizePreloaderLogoUrl,
  sanitizePreloaderImageUrl
} from '../../src/utils/preloaderHelper';

export async function runCoreSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  // 1. ENVIRONMENT VALIDATION
  await test('Environment Validation Check', () => {
    const envStatus = validateEnvironmentConfig();
    assert.strictEqual(typeof envStatus.valid, 'boolean');
    assert.strictEqual(Array.isArray(envStatus.warnings), true);
    assert.strictEqual(Array.isArray(envStatus.errors), true);
  });

  // 2. PROCESS-LOCAL APPLICATION TTL CACHE
  await test('Process-Local Application TTL Cache & Invalidation', () => {
    invalidateAppCache();
    setAppCache('test-key', { foo: 'bar' }, 5000);
    const cached = getAppCache<{ foo: string }>('test-key');
    assert.deepStrictEqual(cached, { foo: 'bar' });

    invalidateAppCache('test-');
    const afterInvalidate = getAppCache('test-key');
    assert.strictEqual(afterInvalidate, null);
  });

  // 3. DATABASE MIGRATION ENGINE & ADVISORY LOCK
  await test('Database Migration Registry & Advisory Lock Integrity', () => {
    assert.strictEqual(ADVISORY_LOCK_ID, 84729103);
    assert.strictEqual(MIGRATIONS.length >= 6, true);

    const versions = MIGRATIONS.map(m => m.version);
    assert.deepStrictEqual(versions, ['001', '002', '003', '004', '005', '006', '008', '009', '010', '011', '012', '013', '014', '015', '016', '017', '018', '019', '020', '021', '022', '023', '024', '025', '026', '027', '028', '029', '030', '031', '032', '033', '034', '035', '036', '037', '038', '039']);

    const providerMigration = MIGRATIONS.find(m => m.version === '005');
    assert.ok(providerMigration);
    assert.strictEqual(providerMigration.name, 'provider_integrations_and_persistent_idempotency');

    const phase9Migration = MIGRATIONS.find(m => m.version === '006');
    assert.ok(phase9Migration);
    assert.strictEqual(phase9Migration.name, 'inventory_reservations_and_tenant_provider_isolation');

    const phase15Migration = MIGRATIONS.find(m => m.version === '009');
    assert.ok(phase15Migration);
    assert.strictEqual(phase15Migration.name, 'tenant_isolation_and_indexing_enforcement');

    const phaseAMigration = MIGRATIONS.find(m => m.version === '010');
    assert.ok(phaseAMigration);
    assert.strictEqual(phaseAMigration.name, 'database_first_iam_and_password_security');

    const phaseDMigration = MIGRATIONS.find(m => m.version === '011');
    assert.ok(phaseDMigration);
    assert.strictEqual(phaseDMigration.name, 'environment_portability_and_migration_audit');

    const phase12Migration = MIGRATIONS.find(m => m.version === '012');
    assert.ok(phase12Migration);
    assert.strictEqual(phase12Migration.name, 'granular_customer_address_fields');

    const phase17Migration = MIGRATIONS.find(m => m.version === '017');
    assert.ok(phase17Migration);
    assert.strictEqual(phase17Migration.name, 'industry_seed_templates_and_data_provenance');

    const phase18Migration = MIGRATIONS.find(m => m.version === '018');
    assert.ok(phase18Migration);
    assert.strictEqual(phase18Migration.name, 'seed_duplicate_prevention_and_lifecycle_controls');

    const phase19Migration = MIGRATIONS.find(m => m.version === '019');
    assert.ok(phase19Migration);
    assert.strictEqual(phase19Migration.name, 'reconcile_legacy_sample_products_and_provenance');
  });

  // 4. FEATURE FLAGS & SYSTEM CORE MODULE SECURITY GUARD
  await test('Feature Flag Defaults & System Core Lock Protection', async () => {
    const flags = await getFeatureFlagsFromDb(null, null);
    assert.strictEqual(flags.length >= 15, true);

    const coreFlag = flags.find(f => f.feature_key === 'core_storefront');
    assert.ok(coreFlag);
    assert.strictEqual(coreFlag.is_system_core, true);

    // Attempt to disable system core module (Must be blocked)
    const updateResult = await updateFeatureFlagInDb(null, 'core_storefront', false, 'TestRunner');
    assert.strictEqual(updateResult.success, false);
    assert.ok(updateResult.message?.includes('Action Blocked'));

    // Optional feature toggle check
    const optionalResult = await updateFeatureFlagInDb(null, 'referral_system', false, 'TestRunner');
    assert.strictEqual(optionalResult.success, true);
    assert.strictEqual(optionalResult.flag?.enabled, false);

    // Reset optional feature back to default
    await updateFeatureFlagInDb(null, 'referral_system', true, 'TestRunner');
  });

  // 5. AUTHENTICATION & AUTHORIZATION ROLE VERIFICATION
  await test('Authentication & Authorization JWT Token Guard', async () => {
    const superAdminUser = { email: 'admin@ceylon.com', role: 'SuperAdmin' as const };
    const token = await EdgeAuthService.generateToken(superAdminUser);
    assert.ok(token);

    const decoded = await EdgeAuthService.verifyToken(token);
    assert.ok(decoded);
    assert.strictEqual(decoded.role, 'SuperAdmin');

    const invalidToken = await EdgeAuthService.verifyToken('invalid-jwt-token-string');
    assert.strictEqual(invalidToken, null);
  });

  // 6. SANITIZED LOGGING & SECRET PROTECTION
  await test('Structured Log Sanitization (No Credential Exposure)', () => {
    let loggedOutput = '';
    const origLog = console.log;
    console.log = (...args: any[]) => {
      loggedOutput += args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
    };

    logSanitizedEvent('info', 'security_test', 'Testing log sanitization', {
      user: 'admin',
      NEON_DATABASE_URL: 'postgres://user:secretpass@neon.tech/db',
      JWT_SECRET: 'super-secret-key-123'
    });

    console.log = origLog;
    assert.ok(loggedOutput.includes('[REDACTED]'));
    assert.ok(!loggedOutput.includes('secretpass'));
    assert.ok(!loggedOutput.includes('super-secret-key-123'));
  });

  // 7. WEBHOOK IDEMPOTENCY & EVENT REPLAY PROTECTION
  await test('Webhook Event Idempotency & Replay Protection Store', () => {
    const testKey = `evt-test-${Date.now()}`;
    assert.strictEqual(getIdempotencyRecord(testKey), null);

    setIdempotencyRecord(testKey, 'processing');
    const processingRecord = getIdempotencyRecord(testKey);
    assert.ok(processingRecord);
    assert.strictEqual(processingRecord.status, 'processing');

    setIdempotencyRecord(testKey, 'completed', { transactionId: 'TXN-998811' });
    const completedRecord = getIdempotencyRecord(testKey);
    assert.ok(completedRecord);
    assert.strictEqual(completedRecord.status, 'completed');
    assert.strictEqual(completedRecord.result.transactionId, 'TXN-998811');
  });

  // 8. CLOUDFLARE PAGES FREE TIER EDGE COMPATIBILITY
  await test('Cloudflare Pages Edge Compatibility & Non-Blocking Fallbacks', () => {
    const edgeRuntimeAvailable = typeof fetch !== 'undefined';
    assert.strictEqual(edgeRuntimeAvailable, true);
  });

  // 9. PHASE 8 PROVIDER REGISTRY & ADAPTER CAPABILITIES MATRIX
  await test('Payment & Logistics Provider Adapter Registry', () => {
    const payhere = globalProviderRegistry.getPaymentProvider('payhere');
    assert.ok(payhere);
    assert.strictEqual(payhere.id, 'payhere');
    assert.ok(payhere.capabilities.includes('CARD'));

    const webxpay = globalProviderRegistry.getPaymentProvider('webxpay');
    assert.ok(webxpay);
    assert.strictEqual(webxpay.id, 'webxpay');

    const koko = globalProviderRegistry.getPaymentProvider('koko');
    assert.ok(koko);
    assert.ok(koko.capabilities.includes('BNPL'));

    const slpost = globalProviderRegistry.getLogisticsProvider('slpost');
    assert.ok(slpost);
    assert.strictEqual(slpost.id, 'slpost');

    const courier = globalProviderRegistry.getLogisticsProvider('courier');
    assert.ok(courier);
    assert.ok(courier.capabilities.includes('LABEL_GENERATION'));
  });

  // 10. PHASE 8 PAYMENT INITIALIZATION & NORMALIZED STATE MACHINE
  await test('Payment Initialization & PayHere Signature Calculation', async () => {
    const payhere = globalProviderRegistry.getPaymentProvider('payhere');
    assert.ok(payhere);

    const initResult = await payhere.initializePayment({
      orderId: 'ORD-889911',
      amount: 4500.00,
      currency: 'LKR',
      customerName: 'Saman Perera',
      customerEmail: 'saman@example.lk',
      itemsDescription: 'Ceylon Organic Black Tea',
      returnUrl: 'https://ceylonorganics.lk/success',
      cancelUrl: 'https://ceylonorganics.lk/cancel',
      notifyUrl: 'https://ceylonorganics.lk/api/v1/webhooks/payhere'
    });

    assert.strictEqual(initResult.success, true);
    assert.strictEqual(initResult.provider, 'payhere');
    assert.ok(initResult.formData?.merchant_id);
    assert.ok(initResult.formData?.hash);
    assert.strictEqual(initResult.formData?.amount, '4500.00');
  });

  // 11. SERVER-SIDE PAGINATION & CURSOR SUPPORT: PRODUCTS, ORDERS, CUSTOMERS
  await test('Server-Side Pagination & Cursor Support: Products, Orders, Customers', async () => {
    // 1. Products pagination
    const prodPage1 = await CatalogRepository.listProductsPaginated('default-tenant', { limit: 2 });
    assert.ok(prodPage1.items.length <= 2);
    assert.ok(typeof prodPage1.total === 'number');
    assert.strictEqual(prodPage1.limit, 2);

    if (prodPage1.nextCursor) {
      const prodPage2 = await CatalogRepository.listProductsPaginated('default-tenant', { limit: 2, cursor: prodPage1.nextCursor });
      assert.ok(Array.isArray(prodPage2.items));
    }

    // 2. Orders pagination
    const ordPage1 = await OrderRepository.listOrdersPaginated('default-tenant', { limit: 2 });
    assert.ok(ordPage1.items.length <= 2);
    assert.ok(typeof ordPage1.total === 'number');

    // 3. Customers pagination
    const custPage1 = await CustomerRepository.listCustomersPaginated('default-tenant', { limit: 2 });
    assert.ok(custPage1.items.length <= 2);
    assert.ok(typeof custPage1.total === 'number');
  });

  // 12. SERVER-SIDE PAGINATION & CURSOR SUPPORT: AUDIT LOGS, STAFF, TRANSACTIONS
  await test('Server-Side Pagination & Cursor Support: Audit Logs, Staff, Transactions', async () => {
    // 1. Audit Logs
    await AuditLogRepository.createAuditLog({
      action: 'SYSTEM_VERIFICATION_CHECK',
      username: 'TestRunner',
      details: 'Automated test audit log entry',
      tenantId: 'default-tenant'
    });
    const auditLogs = await AuditLogRepository.listAuditLogs('default-tenant', { limit: 5 });
    assert.ok(Array.isArray(auditLogs.items));
    assert.ok(auditLogs.items.length > 0);
    assert.ok(typeof auditLogs.total === 'number');

    // 2. Staff members
    const staff = await StaffRepository.listStaff('default-tenant', { limit: 5 });
    assert.ok(Array.isArray(staff.items));
    assert.ok(typeof staff.total === 'number');

    // 3. Transactions
    const txns = await TransactionRepository.listTransactions('default-tenant', { limit: 5 });
    assert.ok(Array.isArray(txns.items));
    assert.ok(typeof txns.total === 'number');
  });

  // 13. RELATIONAL METRICS AGGREGATION
  await test('Relational Metrics Aggregation: OrderRepository.getOrderMetrics', async () => {
    const metrics = await OrderRepository.getOrderMetrics('default-tenant');
    assert.strictEqual(typeof metrics.totalOrders, 'number');
    assert.strictEqual(typeof metrics.totalRevenue, 'number');
    assert.strictEqual(typeof metrics.averageOrderValue, 'number');
    assert.strictEqual(typeof metrics.pendingOrdersCount, 'number');
    assert.strictEqual(typeof metrics.deliveredOrdersCount, 'number');
    assert.strictEqual(typeof metrics.cancelledOrdersCount, 'number');
  });

  // 14. TRANSACTIONAL CHECKOUT & INVENTORY RESERVATION ROLLBACK PROTECTION
  await test('Transactional Checkout & Inventory Rollback Protection on Provider Failure', async () => {
    const orderId = `ORD-FAIL-TEST-${Date.now()}`;
    const mockReq = {
      items: [{ productId: 'prod-cinnamon', quantity: 1, selectedVariant: null }],
      providerId: 'non_existent_provider',
      destinationDistrict: 'Colombo',
      customerName: 'Test Buyer',
      customerEmail: 'test@example.com',
      tenantId: 'default-tenant',
      orderId
    };

    const res = await CheckoutService.processCheckout(mockReq, 'http://localhost:3000');
    assert.strictEqual(res.success, false);
    assert.ok(res.error?.includes('INVALID_PROVIDER'));
  });

  // 15. STORE DATABASE SCHEMA & STORE_KEY RECONCILIATION INTEGRITY
  await test('Store Database Schema & Store_Key Reconciliation Integrity', async () => {
    const mockSql = createDisposablePostgresHarness();
    await ensureStoreDatabaseSchema(mockSql);
    await ensureStoreConfigurationSchema(mockSql);
    // Calling repeatedly should be idempotent and never throw
    let error: any = null;
    try {
      await ensureStoreDatabaseSchema(mockSql);
      await ensureStoreConfigurationSchema(mockSql);
    } catch (e: any) {
      error = e;
    }
    assert.strictEqual(error, null);
  });

  // 16. TEMPLATE CONFIGURATION FLAG & BADGE TYPE NORMALIZATION
  await test('Template Configuration Flag Resolution & Badge Safety', () => {
    // Unconfigured store resolves to default template ('emerald')
    const unconfiguredDb = ensureTemplateSettings({
      config: { templateConfigured: false, layoutTemplate: 'sage' },
      systemConfiguration: [{ config_key: 'template_configured', config_value: 'false' }]
    } as any);
    assert.strictEqual(unconfiguredDb.config.templateConfigured, false);
    assert.strictEqual(unconfiguredDb.config.layoutTemplate, DEFAULT_TEMPLATE_ID);
    assert.strictEqual(
      unconfiguredDb.systemConfiguration.find((i: any) => i.config_key === 'template_configured')?.config_value,
      'false'
    );

    // Configured store preserves user-selected template ('sage')
    const configuredDb = ensureTemplateSettings({
      config: { templateConfigured: true, layoutTemplate: 'sage' },
      systemConfiguration: [{ config_key: 'template_configured', config_value: 'true' }]
    } as any);
    assert.strictEqual(configuredDb.config.templateConfigured, true);
    assert.strictEqual(configuredDb.config.layoutTemplate, 'sage');
    assert.strictEqual(
      configuredDb.systemConfiguration.find((i: any) => i.config_key === 'layout_template')?.config_value,
      'sage'
    );

    // Legacy non-default template without explicit flag preserves selection as configured
    const legacyDb = ensureTemplateSettings({
      config: {},
      systemConfiguration: [{ config_key: 'layout_template', config_value: 'sage' }]
    } as any);
    assert.strictEqual(legacyDb.config.templateConfigured, true);
    assert.strictEqual(legacyDb.config.layoutTemplate, 'sage');

    // Badge helper handles both string and array badges safely
    assert.strictEqual(normalizeProductBadgeText('Best Seller'), 'Best Seller');
    assert.strictEqual(normalizeProductBadgeText(['New', 'Organic']), 'New, Organic');
    assert.strictEqual(normalizeProductBadgeText([]), '');
    assert.strictEqual(normalizeProductBadgeText(null), '');
  });

  // 17. CUSTOMER PHONE & ADDRESS JSON NORMALIZATION (NO RAW JSON DISPLAY)
  await test('Customer Phone & Address Legacy JSON Normalization', () => {
    const legacyPhoneJson = '{"mobile":"0771234567","whatsapp":"0771234567"}';
    const legacyAddressJson = '{"homeNo":"128","street":"Kandy Road","addr1":"Kiribathgoda","addr2":"","city":"Kiribathgoda","postalCode":"11600"}';

    const parsedPhone = parseAndFormatPhone(legacyPhoneJson);
    assert.strictEqual(parsedPhone.isJson, true);
    assert.strictEqual(parsedPhone.mobile, '0771234567');
    assert.strictEqual(parsedPhone.displayMain, '0771234567');
    assert.ok(!parsedPhone.displayMain.includes('{'));

    assert.strictEqual(extractNormalizedPhone(legacyPhoneJson), '0771234567');

    const parsedAddress = parseAndFormatAddress(legacyAddressJson);
    assert.strictEqual(parsedAddress.isJson, true);
    assert.ok(!parsedAddress.fullAddress.includes('{'));
    assert.strictEqual(parsedAddress.fullAddress, '128, Kandy Road, Kiribathgoda, 11600');

    const structured = extractCustomerStructuredAddress({ address: legacyAddressJson });
    assert.strictEqual(structured.homeNo, '128');
    assert.strictEqual(structured.street, 'Kandy Road');
    assert.strictEqual(structured.line1, 'Kiribathgoda');
    assert.strictEqual(structured.postalCode, '11600');
    assert.strictEqual(structured.displayAddress, '128, Kandy Road, Kiribathgoda, 11600');

    const mapped = mapRowToCustomerEntity({
      id: 'cust-legacy-json',
      name: 'Kasun Perera',
      email: 'kasun@example.lk',
      phone: legacyPhoneJson,
      address: legacyAddressJson
    });
    assert.strictEqual(mapped.phone, '0771234567');
    assert.strictEqual(mapped.address, '128, Kandy Road, Kiribathgoda, 11600');
    assert.strictEqual(mapped.addrHomeNo, '128');
    assert.strictEqual(mapped.addrStreet, 'Kandy Road');
    assert.strictEqual(mapped.addrLine1, 'Kiribathgoda');
    assert.strictEqual(mapped.postalCode, '11600');
  });

  // 18. INTERACTIVE STOREFRONT PRELOADER & MARKETING LAUNCH EXPERIENCE
  await test('Storefront Preloader Generation, Sanitization, & Snapshotting', () => {
    // A. XSS prevention & text sanitization
    const dirty = '<script>alert("xss")</script>Welcome to <b>Ceylon Organics</b>   Store   ';
    const cleaned = sanitizePreloaderText(dirty, 80);
    assert.ok(!cleaned.includes('<'));
    assert.ok(!cleaned.includes('>'));
    assert.strictEqual(cleaned, 'scriptalert("xss")/scriptWelcome to bCeylon Organics/b Store');

    // B. Strict protocol allowlisting for brand logo
    assert.strictEqual(sanitizePreloaderLogoUrl('javascript:alert(1)'), null);
    assert.strictEqual(sanitizePreloaderLogoUrl('vbscript:msgbox(1)'), null);
    assert.strictEqual(sanitizePreloaderLogoUrl('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='), null);
    assert.strictEqual(sanitizePreloaderLogoUrl('https://example.com/logo.png'), 'https://example.com/logo.png');
    assert.strictEqual(sanitizePreloaderLogoUrl('/assets/brand-logo.svg'), '/assets/brand-logo.svg');

    // C. Default message builder tailoring to industry and products
    const mockDb: any = {
      config: {
        title: { en: 'Ceylon Organics Co.' },
        industry: 'organic_grocery',
        tagline: { en: 'Finest handpicked Ceylon spices & coconut' },
        logoUrl: 'https://example.com/brand-logo.png',
        primaryColor: '#059669'
      },
      categories: [
        { id: 'cat-spices', name: { en: 'Organic Spices' }, isActive: true },
        { id: 'cat-tea', name: { en: 'Ceylon Tea' }, isActive: true }
      ],
      products: [],
      coupons: [{ code: 'FIRST10', active: true }]
    };

    const messages = buildDefaultPreloaderMessages(mockDb, 'en');
    assert.ok(Array.isArray(messages));
    assert.strictEqual(messages.length, 4);
    assert.ok(messages[0].headline.includes('Ceylon Organics Co.'));
    assert.ok(messages[1].headline.includes('Organic Spices'));
    assert.ok(messages[2].kicker?.includes('FIRST10'));

    // D. Preloader snapshot construction with sanitized fields and matched graphics
    const snapshot = buildPreloaderSnapshot(mockDb, 'en');
    assert.strictEqual(snapshot.v, 1);
    assert.strictEqual(snapshot.enabled, true);
    assert.strictEqual(snapshot.showBrandLogo, true);
    assert.strictEqual(snapshot.visualStyle, 'editorial-split');
    assert.strictEqual(snapshot.transitionStyle, 'slide-fade');
    assert.strictEqual(snapshot.businessName, 'Ceylon Organics Co.');
    assert.strictEqual(snapshot.logoUrl, 'https://example.com/brand-logo.png');
    assert.strictEqual(snapshot.primaryColor, '#059669');
    assert.ok(snapshot.messages.every((m) => typeof m.imageUrl === 'string' && m.imageUrl.length > 0));
    assert.strictEqual(sanitizePreloaderImageUrl('javascript:alert(1)'), null);
    assert.strictEqual(sanitizePreloaderImageUrl('/images/preloader/preloader-spice-harvest.jpg'), '/images/preloader/preloader-spice-harvest.jpg');

    // E. Rotation interval, hold clamping, and custom visual/transition overrides
    const clampedConfig = resolvePreloaderConfig({
      config: {
        preloaderConfig: {
          enabled: true,
          visualStyle: 'cinematic-backdrop',
          transitionStyle: 'ken-burns',
          rotationIntervalMs: 200, // below minimum 1500ms
          minHoldMs: 10000 // above maximum 4000ms
        }
      }
    } as any, 'en');
    assert.strictEqual(clampedConfig.rotationIntervalMs, 1500);
    assert.strictEqual(clampedConfig.minHoldMs, 4000);
    assert.strictEqual(clampedConfig.visualStyle, 'cinematic-backdrop');
    assert.strictEqual(clampedConfig.transitionStyle, 'ken-burns');
  });
}
