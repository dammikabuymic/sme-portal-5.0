import {
  setSetupTestHook,
  sanitizeSetupError,
  mapStoreConfigToOnboardingDraft,
  type InitialSetupOptions,
  type InitialSetupResult,
  type SuperAdminMaintenanceOptions,
  type ConfigChangedField,
  type SuperAdminMaintenanceResult,
  type SetupTestHookPoint,
  type SetupTestHookContext
} from './initialStoreSetup/setupTypesAndMapping';
import { executeInitialSetupWorkflow } from './initialStoreSetup/setupExecuteWorkflow';
import {
  executeSuperAdminMaintenanceWorkflow,
  listConfigRevisionsQuery
} from './initialStoreSetup/setupMaintenanceWorkflow';

export {
  type InitialSetupOptions,
  type InitialSetupResult,
  type SuperAdminMaintenanceOptions,
  type ConfigChangedField,
  type SuperAdminMaintenanceResult,
  type SetupTestHookPoint,
  type SetupTestHookContext,
  setSetupTestHook,
  sanitizeSetupError,
  mapStoreConfigToOnboardingDraft
};

export class InitialStoreSetupService {
  /**
   * Executes database-backed initial store setup transactionally for a tenant based on their onboarding draft,
   * using monotonically increasing database-backed fencing tokens and persistent per-attempt audit history.
   */
  static executeSetup(options: InitialSetupOptions): Promise<InitialSetupResult> {
    return executeInitialSetupWorkflow(options);
  }

  /**
   * Executes SuperAdmin Maintenance Mode configuration overwrite atomically inside a PostgreSQL transaction.
   */
  static executeSuperAdminMaintenance(options: SuperAdminMaintenanceOptions): Promise<SuperAdminMaintenanceResult> {
    return executeSuperAdminMaintenanceWorkflow(options);
  }

  /**
   * Lists preserved configuration revisions for a tenant.
   */
  static listConfigRevisions(tenantId: string, limit: number = 25): Promise<any[]> {
    return listConfigRevisionsQuery(tenantId, limit);
  }
}
