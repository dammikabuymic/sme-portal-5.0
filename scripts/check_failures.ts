import { runCoreSuite } from './testing/coreSuite';
import { runProviderSuite } from './testing/providerSuite';
import { runSecuritySuite } from './testing/securitySuite';
import { runTenantSuite } from './testing/tenantSuite';
import { runMigrationAcceptanceSuite } from './testing/migrationAcceptanceSuite';
import { runPhaseFAuditSuite } from './testing/phaseFAuditSuite';
import { runProductionAuthorityAndTenantSuite } from './testing/productionAuthorityAndTenantSuite';
import { runCommerceDataIntegritySuite } from './testing/commerceDataIntegritySuite';
import { runIndustrySeedAndDataAuthoritySuite } from './testing/industrySeedAndDataAuthoritySuite';
import { IndustrySeedService } from '../src/server/services/industrySeedService';
import fs from 'fs';

process.env.NODE_ENV = 'test';
process.env.SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD || 'test-superadmin-pass-2026';
process.env.MERCHANT_ADMIN_PASSWORD = process.env.MERCHANT_ADMIN_PASSWORD || 'test-admin-pass-2026';
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'test-admin-pass-2026';
process.env.STAFF_PASSWORD = process.env.STAFF_PASSWORD || 'test-staff-pass-2026';
process.env.CUSTOMER_PASSWORD = process.env.CUSTOMER_PASSWORD || 'test-customer-pass-2026';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-32chars-long-2026';
process.env.PAYHERE_MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID || '1234567';
process.env.PAYHERE_SECRET = process.env.PAYHERE_SECRET || 'sandbox_secret_key_88';
process.env.KOKO_MERCHANT_ID = process.env.KOKO_MERCHANT_ID || 'koko_mid_test_77';
process.env.KOKO_SECRET_KEY = process.env.KOKO_SECRET_KEY || 'koko_sec_test_88';
process.env.WEBXPAY_PUBLIC_KEY = process.env.WEBXPAY_PUBLIC_KEY || 'wxp_pub_test_9981';
process.env.WEBXPAY_SECRET_KEY = process.env.WEBXPAY_SECRET_KEY || 'wxp_sec_test_1122';
process.env.GENIE_API_KEY = process.env.GENIE_API_KEY || 'genie_test_key_334';
process.env.COURIER_API_KEY = process.env.COURIER_API_KEY || 'courier_test_key_554';

async function main() {
  await IndustrySeedService.purgeTestEphemeralFixtures().catch(() => {});
  const suites = [
    { name: 'Core', fn: runCoreSuite },
    { name: 'Provider', fn: runProviderSuite },
    { name: 'Security', fn: runSecuritySuite },
    { name: 'Tenant', fn: runTenantSuite },
    { name: 'Migration', fn: runMigrationAcceptanceSuite },
    { name: 'PhaseF', fn: runPhaseFAuditSuite },
    { name: 'ProdAuth', fn: runProductionAuthorityAndTenantSuite },
    { name: 'CommerceIntegrity', fn: runCommerceDataIntegritySuite },
    { name: 'IndustrySeed', fn: runIndustrySeedAndDataAuthoritySuite }
  ];

  const results: Record<string, any> = {};

  for (const s of suites) {
    const failed: string[] = [];
    let passed = 0;
    const test = async (name: string, fn: any) => {
      try {
        await fn();
        passed++;
      } catch (err: any) {
        failed.push(`${name} -> ${err.message}`);
      }
    };
    try {
      await s.fn(test as any);
      results[s.name] = { passed, failedCount: failed.length, failures: failed };
    } catch (e: any) {
      results[s.name] = { passed, error: e.message };
    }
  }

  fs.writeFileSync('test_failures.json', JSON.stringify(results, null, 2));
  console.log('Results written to test_failures.json');
}
main();
