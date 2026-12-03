export const CANONICAL_USER_ID_MAP: Array<{ oldId: string; newId: string; email: string }> = [
  {
    oldId: 'usr-superadmin',
    newId: 'USR-00000000-0000-4000-8000-000000000001',
    email: 'superadmin@ceylonorganics.com'
  },
  {
    oldId: 'usr-merchant-admin',
    newId: 'USR-00000000-0000-4000-8000-000000000002',
    email: 'admin@ceylonorganics.com'
  },
  {
    oldId: 'usr-staff-manager',
    newId: 'USR-00000000-0000-4000-8000-000000000003',
    email: 'staff@ceylonorganics.com'
  },
  {
    oldId: 'usr-cust-anura',
    newId: 'USR-00000000-0000-4000-8000-000000000004',
    email: 'anura@example.com'
  }
];

export interface Migration028Utils {
  tableExists: (tableName: string) => Promise<boolean>;
  columnExists: (tableName: string, columnName: string) => Promise<boolean>;
  indexExists: (indexName: string) => Promise<boolean>;
  safeExec: (fn: () => Promise<any>, label: string) => Promise<void>;
}

export function createMigration028Utils(sql: any): Migration028Utils {
  const tableExists = async (tableName: string): Promise<boolean> => {
    try {
      const rows = await sql`
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = ${tableName}
        LIMIT 1;
      `;
      return Array.isArray(rows) && rows.length > 0;
    } catch {
      return false;
    }
  };

  const columnExists = async (tableName: string, columnName: string): Promise<boolean> => {
    try {
      const rows = await sql`
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = ${tableName}
          AND column_name = ${columnName}
        LIMIT 1;
      `;
      return Array.isArray(rows) && rows.length > 0;
    } catch {
      return false;
    }
  };

  const indexExists = async (indexName: string): Promise<boolean> => {
    try {
      const rows = await sql`
        SELECT 1 FROM pg_indexes
        WHERE schemaname = 'public' AND indexname = ${indexName}
        LIMIT 1;
      `;
      return Array.isArray(rows) && rows.length > 0;
    } catch {
      return false;
    }
  };

  const safeExec = async (fn: () => Promise<any>, label: string) => {
    try {
      await fn();
    } catch (err: any) {
      console.warn(`[Migration 028] ${label} notice:`, err?.message || err);
    }
  };

  return { tableExists, columnExists, indexExists, safeExec };
}
