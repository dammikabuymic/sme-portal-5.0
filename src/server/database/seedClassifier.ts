/**
 * Seed Data Classifier & Test Database Initialization
 *
 * Classifies data strictly into:
 * 1. SYSTEM BOOTSTRAP (Required for any clean environment: Super Admin, System Config, Lookup Tables)
 * 2. DEMO / TEST DATA (Sample products, demo categories, sample customers, test orders, payments, shipments, promotions)
 * 3. PRODUCTION DATA (Authoritative live records created by merchants/customers - NEVER SEED DATA)
 */

import { runMigrations } from './migrations';
import { seedSystemBootstrap } from './seedClassifierBootstrap';
import { seedDemoTestData } from './seedClassifierDemo';
import type { DatabaseInitOptions, DatabaseInitResult } from './seedClassifierTypes';

export * from './seedClassifierTypes';
export { seedSystemBootstrap } from './seedClassifierBootstrap';
export { seedDemoTestData } from './seedClassifierDemo';

/**
 * 3. COMPLETE TEST DATABASE INITIALIZATION PIPELINE
 */
export async function initializeTestDatabase(
  sql: any,
  options: DatabaseInitOptions = { includeDemoData: true }
): Promise<DatabaseInitResult> {
  console.log('[Test DB Init] Starting test database initialization pipeline...');

  const migrationResult = await runMigrations(sql);
  await seedSystemBootstrap(sql);

  let demoApplied = false;
  if (options.includeDemoData) {
    await seedDemoTestData(sql);
    demoApplied = true;
  }

  console.log(`[Test DB Init] Test database ready! Current Schema Version: ${migrationResult.currentVersion}`);

  return {
    migrationsApplied: migrationResult.applied,
    currentSchemaVersion: migrationResult.currentVersion,
    systemBootstrapApplied: true,
    demoDataApplied: demoApplied,
    timestamp: new Date().toISOString()
  };
}
