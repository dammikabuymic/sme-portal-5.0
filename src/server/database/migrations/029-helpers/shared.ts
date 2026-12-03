export interface Migration029Utils {
  tableExists: (tableName: string) => Promise<boolean>;
  columnExists: (tableName: string, columnName: string) => Promise<boolean>;
  constraintExists: (constraintName: string) => Promise<boolean>;
  safeExec: (fn: () => Promise<any>, label: string) => Promise<void>;
  extractLabel: (val: any) => string;
}

export type ExactIdOverridesMap = {
  users: Map<string, string>;
  staff: Map<string, string>;
  districts: Map<string, string>;
  couriers: Map<string, string>;
  pickup_locations: Map<string, string>;
  categories: Map<string, string>;
  products: Map<string, string>;
  customers: Map<string, string>;
  orders: Map<string, string>;
  coupons: Map<string, string>;
  referral_promoters: Map<string, string>;
  promotion_events: Map<string, string>;
  referral_tracking: Map<string, string>;
};

export function createMigration029Utils(sql: any): Migration029Utils {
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

  const constraintExists = async (constraintName: string): Promise<boolean> => {
    try {
      const rows = await sql`
        SELECT 1 FROM pg_constraint c
        JOIN pg_namespace n ON n.oid = c.connamespace
        WHERE n.nspname = 'public' AND c.conname = ${constraintName}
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
      console.warn(`[Migration 029] ${label} notice:`, err?.message || err);
    }
  };

  const extractLabel = (val: any): string => {
    if (!val) return '';
    if (typeof val === 'string') {
      if (val.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(val);
          return String(parsed.en || Object.values(parsed)[0] || val);
        } catch {
          return val;
        }
      }
      return val;
    }
    if (typeof val === 'object') {
      return String(val.en || Object.values(val)[0] || '');
    }
    return String(val);
  };

  return { tableExists, columnExists, constraintExists, safeExec, extractLabel };
}
