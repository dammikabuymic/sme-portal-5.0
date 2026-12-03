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
import { TestStats, runTestCase, printTestHeader, printTestSummary } from './tests/reporterHelpers';
import { runCoreSuite } from './testing/coreSuite';
import { runProviderSuite } from './testing/providerSuite';
import { runSecuritySuite } from './testing/securitySuite';
import { runTenantSuite } from './testing/tenantSuite';
import { runMigrationAcceptanceSuite } from './testing/migrationAcceptanceSuite';
import { runPhaseFAuditSuite } from './testing/phaseFAuditSuite';
import { runProductionAuthorityAndTenantSuite } from './testing/productionAuthorityAndTenantSuite';
import { runCommerceDataIntegritySuite } from './testing/commerceDataIntegritySuite';
import { runIndustrySeedAndDataAuthoritySuite } from './testing/industrySeedAndDataAuthoritySuite';
import { runIdStandardizationAndSeedIntegritySuite } from './testing/idStandardizationAndSeedIntegritySuite';
import { runBankSlipVerificationSuite } from './testing/bankSlipVerificationSuite';
import { runStep07dSecretsAndReadinessSuite } from './testing/step07dSecretsAndReadinessSuite';
import { runVendorOnboardingAndSuperAdminMaintenanceSuite } from './testing/vendorOnboardingAndSuperAdminMaintenanceSuite';
import { runStep06aCorrectionSuite } from './testing/step06aCorrectionSuite';
import { runStep06cCloudflareTransactionSuite } from './testing/step06cCloudflareTransactionSuite';
import { runSupportAndInquiriesWorkflowSuite } from './testing/supportAndInquiriesWorkflowSuite';
import { runPasswordLifecycleAndSuperAdminWorkflowSuite } from './testing/passwordLifecycleAndSuperAdminWorkflowSuite';
import { runResendAndCommunicationsWorkflowSuite } from './testing/resendAndCommunicationsWorkflowSuite';
import { runCloudflareDeployAndBootstrapSuite } from './testing/cloudflareDeployAndBootstrapSuite';
import { runAdminViewModeSuite } from './testing/adminViewModeSuite';

import { IndustrySeedService } from '../src/server/services/industrySeedService';

async function runAllRegressionTests() {
  printTestHeader('CEYLON ORGANICS / OMNISTORE - SAAS TENANT ENTITLEMENTS REGRESSION TEST SUITE');

  // Pre-test cleanup: purge ephemeral test runner fixtures only
  await IndustrySeedService.purgeTestEphemeralFixtures().catch(() => {});

  const stats: TestStats = { passed: 0, failed: 0 };
  const test = (name: string, fn: () => Promise<void> | void) => runTestCase(name, fn, stats);

  try {
    await runCoreSuite(test);
    await runProviderSuite(test);
    await runSecuritySuite(test);
    await runTenantSuite(test);
    await runMigrationAcceptanceSuite(test);
    await runPhaseFAuditSuite(test);
    await runProductionAuthorityAndTenantSuite(test);
    await runCommerceDataIntegritySuite(test);
    await runIndustrySeedAndDataAuthoritySuite(test);
    await runIdStandardizationAndSeedIntegritySuite(test);
    await runBankSlipVerificationSuite(test);
    await runStep07dSecretsAndReadinessSuite(test);
    await runVendorOnboardingAndSuperAdminMaintenanceSuite(test);
    await runStep06aCorrectionSuite(test);
    await runStep06cCloudflareTransactionSuite(test);
    await runSupportAndInquiriesWorkflowSuite(test);
    await runPasswordLifecycleAndSuperAdminWorkflowSuite(test);
    await runResendAndCommunicationsWorkflowSuite(test);
    await runCloudflareDeployAndBootstrapSuite(test);
    await runAdminViewModeSuite(test);
  } finally {
    // Post-test cleanup: purge ephemeral test fixtures safely without touching merchant data
    await IndustrySeedService.purgeTestEphemeralFixtures().catch(() => {});
  }

  printTestSummary(stats);

  if (stats.failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAllRegressionTests().catch((err) => {
  console.error('Fatal Test Runner Exception:', err);
  process.exit(1);
});
