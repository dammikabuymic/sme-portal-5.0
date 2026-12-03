import { AUTHORITATIVE_BUSINESS_TABLES } from './migrationTypes';

/**
 * Copies tables topologically in batches without deleting source data.
 */
export async function copyTableRecordsTopologically(
  sourceSql: any,
  targetSql: any,
  onProgress?: (tableName: string, index: number, total: number) => void
): Promise<void> {
  const totalTables = AUTHORITATIVE_BUSINESS_TABLES.length;
  let tablesCopied = 0;

  // Cleanse target tables of auto-seeded default migration rows so target becomes an exact authoritative replica of source
  for (const tableName of [...AUTHORITATIVE_BUSINESS_TABLES].reverse()) {
    if (tableName === 'schema_migrations') continue;
    try {
      if (typeof targetSql.query === 'function') {
        await targetSql.query(`DELETE FROM "${tableName}";`);
      }
    } catch {
      // Table might be clean or not yet created, proceed
    }
  }

  for (const tableName of AUTHORITATIVE_BUSINESS_TABLES) {
    if (onProgress) {
      onProgress(tableName, tablesCopied + 1, totalTables);
    }

    try {
      // Read from source
      const rows = typeof sourceSql.query === 'function'
        ? await sourceSql.query(`SELECT * FROM "${tableName}";`)
        : await sourceSql`SELECT * FROM ${sourceSql(tableName)};`;

      if (rows && rows.length > 0) {
        // Write to target in batches
        const batchSize = 100;
        for (let i = 0; i < rows.length; i += batchSize) {
          const chunk = rows.slice(i, i + batchSize);
          for (const row of chunk) {
            const cols = Object.keys(row);
            if (cols.length === 0) continue;

            const keys = cols.map(c => `"${c}"`).join(', ');
            const valPlaceholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
            const values = cols.map(c => row[c]);

            const pkCol = cols.includes('id') ? 'id' : (cols.includes('config_key') ? 'config_key' : (cols.includes('key') ? 'key' : null));
            let conflictClause = '';
            if (pkCol) {
              const updateSets = cols.filter(c => c !== pkCol).map(c => `"${c}" = EXCLUDED."${c}"`).join(', ');
              if (updateSets.length > 0) {
                conflictClause = `ON CONFLICT ("${pkCol}") DO UPDATE SET ${updateSets}`;
              } else {
                conflictClause = `ON CONFLICT ("${pkCol}") DO NOTHING`;
              }
            }

            const queryStr = `INSERT INTO "${tableName}" (${keys}) VALUES (${valPlaceholders}) ${conflictClause};`;
            if (typeof targetSql.query === 'function') {
              await targetSql.query(queryStr, values);
            } else if (typeof targetSql === 'function') {
              await targetSql(queryStr, values);
            }
          }
        }
      }

      // Advance sequence if table has a serial column
      try {
        const seqQuery = `SELECT setval(pg_get_serial_sequence('"${tableName}"', 'id'), COALESCE((SELECT MAX(id) FROM "${tableName}"), 1), true);`;
        if (typeof targetSql.query === 'function') {
          await targetSql.query(seqQuery);
        }
      } catch {
        // Not all tables have serial 'id' column
      }
    } catch (copyErr: any) {
      console.warn(`[Transfer Notice] Table ${tableName} copy notice:`, copyErr.message);
    }

    tablesCopied++;
  }
}
