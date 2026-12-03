/**
 * Isolated in-memory relational PostgreSQL tagged-template mock client
 * that strictly adheres to the @neondatabase/serverless tagged-template and .query() interface.
 */
export function createDisposablePostgresHarness(initialTables: Record<string, any[]> = {}) {
  const tableData: Map<string, any[]> = new Map();
  const sequences: Map<string, number> = new Map();

  for (const [tName, rows] of Object.entries(initialTables)) {
    tableData.set(tName, JSON.parse(JSON.stringify(rows)));
    sequences.set(tName, rows.length);
  }

  // Tagged template function
  const client: any = async (strings: TemplateStringsArray | string, ...values: any[]) => {
    if (typeof strings === 'string') {
      return client.query(strings, values[0] || []);
    }
    const query = strings.reduce((prev, curr, i) => prev + '$' + i + curr);
    return client.query(query, values);
  };

  client.query = async (sqlText: string, params: any[] = []) => {
    const text = sqlText.trim();

    // 1. Health / ping
    if (text.includes('SELECT 1') || text.includes('current_database()')) {
      return [{ connected: 1, db_name: 'disposable_pg_test', pg_version: 'PostgreSQL 16.2 (Mock Test Harness)' }];
    }

    // 1b. Schema migrations lock
    if (text.includes('schema_migrations_lock')) {
      if (text.includes('UPDATE')) {
        return [{ locked: true }];
      }
      return [];
    }

    // 2. Information schema tables count
    if (text.includes('information_schema.tables')) {
      const match = text.match(/table_name\s*=\s*'([^']+)'/) || text.match(/table_name\s*=\s*\$1/);
      let targetT = match ? match[1] : null;
      if (!targetT && params.length > 0) targetT = params[0];
      if (targetT && tableData.has(targetT)) {
        return [{ count: 1 }];
      }
      return [{ count: 1 }]; // Assume table exists in test harness
    }

    // 3. Select count
    if (text.startsWith('SELECT COUNT(*)')) {
      const match = text.match(/FROM\s+"?([a-zA-Z0-9_]+)"?/i);
      const tName = match ? match[1] : 'unknown';
      const rows = tableData.get(tName) || [];
      return [{ count: rows.length, c: rows.length }];
    }

    // Delete statement
    if (text.startsWith('DELETE FROM')) {
      const match = text.match(/DELETE FROM\s+"?([a-zA-Z0-9_]+)"?/i);
      if (match) {
        const tName = match[1];
        if (!/\bWHERE\b/i.test(text)) {
          tableData.set(tName, []);
          return [];
        }
        const existing = tableData.get(tName) || [];
        const anyMatch = text.match(/\bWHERE\s+"?([a-zA-Z0-9_]+)"?\s*=\s*ANY\s*\(\s*\$(\d+)\s*\)/i);
        if (anyMatch) {
          const col = anyMatch[1];
          const paramList = params[Number(anyMatch[2]) - 1];
          const delSet = new Set(Array.isArray(paramList) ? paramList : []);
          tableData.set(tName, existing.filter((r: any) => !delSet.has(r?.[col])));
          return [];
        }
        const eqMatch = text.match(/\bWHERE\s+"?([a-zA-Z0-9_]+)"?\s*=\s*\$(\d+)/i);
        if (eqMatch) {
          const col = eqMatch[1];
          const targetVal = params[Number(eqMatch[2]) - 1];
          tableData.set(tName, existing.filter((r: any) => r?.[col] !== targetVal));
          return [];
        }
        return [];
      }
      return [];
    }

    // 4. Select all rows / filtered rows
    if (text.startsWith('SELECT * FROM') || text.startsWith('SELECT')) {
      // Handle Migration 039 orphan store_config LEFT JOIN tenants WHERE t.id IS NULL check
      if (/FROM\s+"?store_config"?\s+sc/i.test(text) && /LEFT\s+JOIN\s+"?tenants"?\s+t/i.test(text) && /WHERE\s+t\.id\s+IS\s+NULL/i.test(text)) {
        const scRows = tableData.get('store_config') || [];
        const tenantRows = tableData.get('tenants') || [];
        const knownTenantIds = new Set<string>();
        for (const tr of tenantRows) {
          if (tr?.id) knownTenantIds.add(String(tr.id).trim());
          if (tr?.system_uid) knownTenantIds.add(String(tr.system_uid).trim());
        }
        const orphans = scRows.filter((sc: any) => {
          const rawTid = sc?.tenant_id == null ? '' : String(sc.tenant_id).trim();
          const normalizedTid = (!rawTid || rawTid === 'default' || rawTid === 'default-tenant')
            ? 'TNT-DEF-001'
            : rawTid;
          return !knownTenantIds.has(normalizedTid);
        });
        return JSON.parse(JSON.stringify(orphans.slice(0, 5)));
      }

      const match = text.match(/FROM\s+"?([a-zA-Z0-9_]+)"?/i);
      if (match) {
        const tName = match[1];
        let rows = tableData.get(tName) || [];
        if (text.includes('WHERE id =') && params.length > 0) {
          const idVal = params[0];
          rows = rows.filter((r: any) => r.id === idVal);
        } else if (text.includes('WHERE tenant_id =') && params.length > 0) {
          const tVal = params[0];
          rows = rows.filter((r: any) => !r.tenant_id || r.tenant_id === tVal);
        }
        return JSON.parse(JSON.stringify(rows));
      }
      return [{ test: 1 }];
    }

    // 4b. Update statement
    if (text.startsWith('UPDATE')) {
      const match = text.match(/UPDATE\s+"?([a-zA-Z0-9_]+)"?/i);
      if (match) {
        const tName = match[1];
        const rows = tableData.get(tName) || [];
        return rows;
      }
      return [];
    }

    // 5. Insert statement
    if (text.startsWith('INSERT INTO')) {
      const match = text.match(/INSERT INTO\s+"?([a-zA-Z0-9_]+)"?\s*\(([^)]+)\)/i);
      if (match) {
        const tName = match[1];
        const colNames = match[2].split(',').map(c => c.trim().replace(/"/g, ''));
        const row: any = {};

        // Parse VALUES (...) tuple when present so inline SQL literals ('default', CURRENT_TIMESTAMP, etc.)
        // do not misalign positional $1, $2 parameters.
        const valuesIdx = text.search(/\bVALUES\s*\(/i);
        let parsedExprs: string[] | null = null;
        if (valuesIdx >= 0) {
          const openParen = text.indexOf('(', valuesIdx);
          if (openParen >= 0) {
            let depth = 1;
            let inStr = false;
            let endParen = -1;
            for (let i = openParen + 1; i < text.length; i++) {
              const ch = text[i];
              if (ch === "'") {
                if (inStr && text[i + 1] === "'") {
                  i++;
                  continue;
                }
                inStr = !inStr;
              } else if (!inStr) {
                if (ch === '(') depth++;
                else if (ch === ')') {
                  depth--;
                  if (depth === 0) {
                    endParen = i;
                    break;
                  }
                }
              }
            }
            if (endParen > openParen) {
              const inner = text.slice(openParen + 1, endParen);
              const tokens: string[] = [];
              let cur = '';
              let inS = false;
              let d = 0;
              for (let i = 0; i < inner.length; i++) {
                const ch = inner[i];
                if (ch === "'") {
                  if (inS && inner[i + 1] === "'") {
                    cur += "''";
                    i++;
                    continue;
                  }
                  inS = !inS;
                  cur += ch;
                } else if (!inS && ch === '(') {
                  d++;
                  cur += ch;
                } else if (!inS && ch === ')') {
                  d--;
                  cur += ch;
                } else if (!inS && d === 0 && ch === ',') {
                  tokens.push(cur.trim());
                  cur = '';
                } else {
                  cur += ch;
                }
              }
              if (cur.trim()) tokens.push(cur.trim());
              if (tokens.length === colNames.length) {
                parsedExprs = tokens;
              }
            }
          }
        }

        const resolveValueToken = (expr: string): any => {
          const withoutCast = expr.replace(/::[a-zA-Z0-9_\[\]\s]+$/i, '').trim();
          const paramMatch = withoutCast.match(/^\$(\d+)$/);
          if (paramMatch) {
            return params[Number(paramMatch[1]) - 1];
          }
          if (/^NULL$/i.test(withoutCast)) return null;
          if (/^TRUE$/i.test(withoutCast)) return true;
          if (/^FALSE$/i.test(withoutCast)) return false;
          if (/^(CURRENT_TIMESTAMP|NOW\(\))$/i.test(withoutCast)) return new Date().toISOString();
          if (/^-?\d+(\.\d+)?$/.test(withoutCast)) return Number(withoutCast);
          if (withoutCast.startsWith("'") && withoutCast.endsWith("'")) {
            return withoutCast.slice(1, -1).replace(/''/g, "'");
          }
          return withoutCast;
        };

        if (parsedExprs) {
          colNames.forEach((col, idx) => {
            row[col] = resolveValueToken(parsedExprs![idx]);
          });
        } else {
          colNames.forEach((col, idx) => {
            row[col] = params[idx];
          });
        }

        if (!tableData.has(tName)) {
          tableData.set(tName, []);
        }
        const rows = tableData.get(tName)!;

        // Check primary key conflict
        const pkCol = row.id ? 'id' : (row.config_key ? 'config_key' : null);
        if (pkCol && row[pkCol]) {
          const existingIdx = rows.findIndex(r => r[pkCol] === row[pkCol]);
          if (existingIdx >= 0) {
            if (text.includes('DO UPDATE')) {
              rows[existingIdx] = { ...rows[existingIdx], ...row };
            }
            // If DO NOTHING, skip
            return [];
          }
        }
        rows.push(row);
        const currSeq = (sequences.get(tName) || 0) + 1;
        sequences.set(tName, currSeq);
        return [row];
      }
      return [];
    }

    // 6. Sequence / setval
    if (text.includes('setval')) {
      const match = text.match(/setval\([^,]+,\s*([^,]+),/);
      if (match) {
        return [{ setval: parseInt(match[1]) || 1 }];
      }
      return [{ setval: 1 }];
    }

    // Default return
    return [];
  };

  client._tableData = tableData;
  client._sequences = sequences;
  return client;
}
