import { ConnectionHealthResult } from '../../database/connectionFactory';

export type MigrationJobStatus = 
  | 'QUEUED'
  | 'PRECHECK'
  | 'BACKUP'
  | 'COPYING'
  | 'VALIDATING'
  | 'READY_FOR_CUTOVER'
  | 'CUTOVER'
  | 'VERIFYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'ROLLBACK_REQUIRED'
  | 'CANCELLED';

export type TargetDatabaseState = 'EMPTY' | 'SCHEMA_ONLY' | 'SEEDED_TEST_DB' | 'EXISTING_BUSINESS_DATA';

export interface PreflightCheckResult {
  canProceed: boolean;
  sourceHealth: ConnectionHealthResult;
  targetHealth: ConnectionHealthResult;
  sourceHostMasked: string;
  targetHostMasked: string;
  sourceSchemaVersion: string;
  targetSchemaVersion: string;
  schemaCompatible: boolean;
  pendingTargetMigrations: string[];
  tablesCount: number;
  targetState: TargetDatabaseState;
  targetStateDetails: string;
  checks: {
    sourceReachable: boolean;
    targetReachable: boolean;
    targetWritable: boolean;
    schemaCompatible: boolean;
    targetStateSafe: boolean;
  };
  errors: string[];
}

export interface TableInventoryRecord {
  tableName: string;
  rowCount: number;
}

export interface SourceSnapshot {
  snapshotId: string;
  timestamp: string;
  sourceHostMasked: string;
  schemaVersion: string;
  tables: Record<string, number>;
  totalRows: number;
}

export interface TableValidationDiff {
  tableName: string;
  sourceCount: number;
  targetCount: number;
  matched: boolean;
}

export interface ValidationReport {
  passed: boolean;
  totalTablesChecked: number;
  tablesMatched: number;
  diffs: TableValidationDiff[];
  sampleIntegrityChecks: {
    usersPreserved: boolean;
    productsPreserved: boolean;
    ordersPreserved: boolean;
    customersPreserved: boolean;
  };
  details: string;
}

export interface MigrationJob {
  id: string;
  status: MigrationJobStatus;
  step: string;
  progressPercent: number;
  sourceHostMasked: string;
  targetHostMasked: string;
  sourceSchemaVersion: string;
  targetSchemaVersion: string;
  preflight?: PreflightCheckResult;
  snapshot?: SourceSnapshot;
  validation?: ValidationReport;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  initiator: {
    userId: string | null;
    email: string;
    role: string;
  };
  sourceClient?: any;
  targetClient?: any;
  targetUrlMasked?: string;
  targetUrlRaw?: string;
  errorMessage?: string;
  cutoverApproved: boolean;
  skipTargetSchemaMigrations?: boolean;
}

// Authoritative list of business tables to migrate in topological dependency order
export const AUTHORITATIVE_BUSINESS_TABLES = [
  'system_configuration',
  'site_templates',
  'industries',
  'industry_product_attributes',
  'districts',
  'couriers',
  'pickup_locations',
  'static_translations',
  'translation_glossary',
  'translation_cache',
  'translation_memory',
  'feature_flags',
  'store_config',
  'tenants',
  'users',
  'password_history',
  'categories',
  'products',
  'inventory_reservations',
  'customers',
  'orders',
  'payments',
  'shipments',
  'payment_audit_logs',
  'coupons',
  'referral_promoters',
  'referral_tracking',
  'tenant_provider_configs',
  'audit_logs',
  'webhook_events'
];
