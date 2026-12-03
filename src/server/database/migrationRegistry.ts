export interface Migration {
  version: string;
  name: string;
  up: (sql: any) => Promise<void>;
  /** When true and a Pool is available, wraps up() + schema_migrations insert inside BEGIN/COMMIT/ROLLBACK */
  transactional?: boolean;
}

export interface RunMigrationsOptions {
  /** Optional pg/Neon Pool enabling stateful session advisory locks and real BEGIN/COMMIT/ROLLBACK transactions */
  pool?: any;
}

export interface MigrationRecord {
  id: number | string;
  version: string;
  name: string;
  executed_at: string;
  checksum?: string;
  execution_time_ms?: number;
}

// Global list of registered versioned migrations
import { migration001Baseline } from './migrations/001_baseline_schema';
import { migration002Constraints } from './migrations/002_data_integrity_constraints';
import { migration003ReferenceData } from './migrations/003_seed_reference_data';
import { migration004FeatureFlags } from './migrations/004_feature_flags';
import { migration005ProviderIntegrations } from './migrations/005_provider_integrations';
import { migration006InventoryReservationsAndIsolation } from './migrations/006_inventory_reservations_and_provider_isolation';
import { migration008TenantEntitlements } from './migrations/008_tenant_entitlements';
import { migration009TenantIsolation } from './migrations/009_tenant_isolation_database_enforcement';
import { migration010DatabaseFirstIAM } from './migrations/010_database_first_iam_and_password_security';
import { migration011EnvironmentAndMigrationAudit } from './migrations/011_environment_and_migration_audit';
import { migration012GranularCustomerAddressFields } from './migrations/012_granular_customer_address_fields';
import { migration013ProductCategoryIndexing } from './migrations/013_product_category_performance_indexing';
import { migration014RelationalHardening } from './migrations/014_enterprise_relational_hardening';
import { migration015ReconcileSchemaDrift } from './migrations/015_reconcile_schema_drift_and_pagination_indexes';
import { migration016ConsolidateArchitecture } from './migrations/016_consolidate_architecture_and_reconcile_drift';
import { migration017IndustrySeedTemplatesAndDataProvenance } from './migrations/017_industry_seed_templates_and_data_provenance';
import { migration018SeedDuplicatePreventionAndLifecycleControls } from './migrations/018_seed_duplicate_prevention_and_lifecycle_controls';
import { migration019ReconcileLegacySampleProducts } from './migrations/019_reconcile_legacy_sample_products_and_provenance';
import { migration020InquiriesAndReturns } from './migrations/020_inquiries_and_returns';
import { migration021AdvancedThemePalettes } from './migrations/021_advanced_theme_palettes';
import { migration022PrmsAndMultilingualCms } from './migrations/022_prms_and_multilingual_cms';
import { migration023AddUserIdToOrders } from './migrations/023_add_user_id_to_orders';
import { migration024SeedDefaultIamTestAccounts } from './migrations/024_seed_default_iam_test_accounts';
import { migration025EnsureDefaultSuperadminTestAccount } from './migrations/025_ensure_default_superadmin_test_account';
import { migration026ReconcileIndustryDynamicContent } from './migrations/026_reconcile_industry_dynamic_content';
import { migration027StandardizeIdsCustomIdsAndUserCleanup } from './migrations/027_standardize_ids_custom_ids_and_user_cleanup';
import { migration028StandardizeRemainingTableIdsAndRemigrateSeeds } from './migrations/028_standardize_remaining_table_ids_and_remigrate_seeds';
import { migration029ReformatLogicalTableIdsAndRebindFks } from './migrations/029_reformat_logical_table_ids_and_rebind_fks';
import { migration030BankSlipsAndUploads } from './migrations/030_bank_slips_and_pending_uploads';
import { migration031BankSlipEvidenceHardening } from './migrations/031_bank_slip_evidence_and_audit_hardening';
import { migration032CategoryIconAndVisualType } from './migrations/032_category_icon_and_visual_type';
import { migration033IndustryContentSyncAndExtensibility } from './migrations/033_industry_content_sync_and_extensibility';
import { migration034ReconcileIndustryTemplatesAndTenantsSchema } from './migrations/034_reconcile_industry_templates_and_tenants_schema';
import { migration035VendorOnboardingState } from './migrations/035_vendor_onboarding_state';
import { migration036OnboardingDrafts } from './migrations/036_onboarding_drafts';
import { migration037SetupFencingAndAttemptHistory } from './migrations/037_setup_fencing_and_attempt_history';
import { migration038WebhookFencingAndRecovery } from './migrations/038_webhook_fencing_and_recovery';
import { migration039VendorConfigRevisionsAndCentralLifecycle } from './migrations/039_vendor_config_revisions_and_central_lifecycle';

export const MIGRATIONS: Migration[] = [
  migration001Baseline,
  migration002Constraints,
  migration003ReferenceData,
  migration004FeatureFlags,
  migration005ProviderIntegrations,
  migration006InventoryReservationsAndIsolation,
  migration008TenantEntitlements,
  migration009TenantIsolation,
  migration010DatabaseFirstIAM,
  migration011EnvironmentAndMigrationAudit,
  migration012GranularCustomerAddressFields,
  migration013ProductCategoryIndexing,
  migration014RelationalHardening,
  migration015ReconcileSchemaDrift,
  migration016ConsolidateArchitecture,
  migration017IndustrySeedTemplatesAndDataProvenance,
  migration018SeedDuplicatePreventionAndLifecycleControls,
  migration019ReconcileLegacySampleProducts,
  migration020InquiriesAndReturns,
  migration021AdvancedThemePalettes,
  migration022PrmsAndMultilingualCms,
  migration023AddUserIdToOrders,
  migration024SeedDefaultIamTestAccounts,
  migration025EnsureDefaultSuperadminTestAccount,
  migration026ReconcileIndustryDynamicContent,
  migration027StandardizeIdsCustomIdsAndUserCleanup,
  migration028StandardizeRemainingTableIdsAndRemigrateSeeds,
  migration029ReformatLogicalTableIdsAndRebindFks,
  migration030BankSlipsAndUploads,
  migration031BankSlipEvidenceHardening,
  migration032CategoryIconAndVisualType,
  migration033IndustryContentSyncAndExtensibility,
  migration034ReconcileIndustryTemplatesAndTenantsSchema,
  migration035VendorOnboardingState,
  migration036OnboardingDrafts,
  migration037SetupFencingAndAttemptHistory,
  migration038WebhookFencingAndRecovery,
  migration039VendorConfigRevisionsAndCentralLifecycle
];

export const REQUIRED_SCHEMA_VERSION = '039';

export function compareSchemaVersions(currentVersion: string, requiredVersion: string = REQUIRED_SCHEMA_VERSION): {
  compatible: boolean;
  currentVersion: string;
  requiredVersion: string;
  pendingVersions: string[];
} {
  const currentIndex = MIGRATIONS.findIndex(m => m.version === currentVersion);
  const requiredIndex = MIGRATIONS.findIndex(m => m.version === requiredVersion);

  const pending: string[] = [];
  if (currentIndex < requiredIndex) {
    for (let i = Math.max(0, currentIndex + 1); i <= requiredIndex; i++) {
      pending.push(MIGRATIONS[i].version);
    }
  }

  return {
    compatible: currentIndex >= requiredIndex,
    currentVersion,
    requiredVersion,
    pendingVersions: pending
  };
}
