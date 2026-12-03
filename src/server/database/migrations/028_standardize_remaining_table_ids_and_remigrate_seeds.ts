import { Migration } from '../migrations';
import { createMigration028Utils } from './028-helpers/shared';
import { ensure028ColumnsAndIndexes } from './028-helpers/ensureColumnsAndIndexes';
import { backfill028NullUids } from './028-helpers/backfillNullUids';
import {
  remap028LegacyUsersAndCustomers,
  remigrate028IndustryTemplates,
  remap028LegacyRecordsAndSequences
} from './028-helpers/remapAndReseed';

/**
 * Migration 028: Standardize Remaining Table IDs & Safely Remigrate Seed Data
 */
export const migration028StandardizeRemainingTableIdsAndRemigrateSeeds: Migration = {
  version: '028',
  name: 'standardize_remaining_table_ids_and_remigrate_seeds',
  up: async (sql: any) => {
    console.log('[Migration 028] Standardizing remaining table IDs and verifying seed data consistency...');
    const utils = createMigration028Utils(sql);

    await ensure028ColumnsAndIndexes(sql, utils);
    await backfill028NullUids(sql, utils);
    await remap028LegacyUsersAndCustomers(sql, utils);
    await remigrate028IndustryTemplates(sql, utils);
    await remap028LegacyRecordsAndSequences(sql, utils);

    console.log('[Migration 028] Completed remaining table ID standardization and seed remigration.');
  }
};
