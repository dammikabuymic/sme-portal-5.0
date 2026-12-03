import dotenv from 'dotenv';
import { neon, Pool } from '@neondatabase/serverless';
import { runMigrations, getExecutedMigrations, MIGRATIONS, REQUIRED_SCHEMA_VERSION, compareSchemaVersions } from './migrations';
import { provisionNewVendorInstallation } from '../services/tenantProvisioningService';
import { resolveDirectConnectionString, resolvePooledConnectionString } from './connectionFactory';
import { seedNeonRelationalTables } from '../modules/database/seedNeonRelational';
import { INITIAL_DATABASE } from '../../data';
import { syncEnvCredentialOverrides } from '../services/iam/iamEnvOverride';

dotenv.config();

function readCliFlag(args: string[], flagName: string): string | undefined {
  const prefix = `${flagName}=`;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flagName && i + 1 < args.length) {
      return args[i + 1];
    }
    if (args[i].startsWith(prefix)) {
      return args[i].slice(prefix.length);
    }
  }
  return undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const requireDb = args.includes('--require-db') || process.env.CI === 'true';
  const schemaOnly = args.includes('--schema-only');
  const forceSeed = args.includes('--force');
  const filteredArgs = args.filter(a => a !== '--require-db' && a !== '--schema-only' && a !== '--force');
  const command = filteredArgs[0] || 'status';
  const neonUrl = (process.env.NEON_DATABASE_URL || process.env.DATABASE_URL || '').trim();

  if (!neonUrl) {
    console.error('[DB CLI] NEON_DATABASE_URL is not set in environment.');
    if (requireDb || command === 'provision' || command === 'seed' || command === 'bootstrap') {
      console.error('[DB CLI Error] Database check failed: NEON_DATABASE_URL is required but was not provided.');
      process.exit(1);
    }
    console.log('[DB CLI] Application operating in local storage mode.');
    process.exit(0);
  }

  const sql = neon(resolvePooledConnectionString(neonUrl));
  const needsStatefulPool = command === 'migrate' || command === 'provision' || command === 'bootstrap';
  const pool = needsStatefulPool
    ? new Pool({
        connectionString: resolveDirectConnectionString(neonUrl),
        max: 2,
        idleTimeoutMillis: 10000,
        connectionTimeoutMillis: 10000
      })
    : null;

  try {
    if (command === 'status') {
      console.log('[DB CLI] Checking PostgreSQL Database Migration Status...');
      const executed = await getExecutedMigrations(sql, { skipEnsure: true }).catch((err: any) => {
        if (err?.code === '42P01' || String(err?.message || '').toLowerCase().includes('does not exist')) {
          return [];
        }
        throw err;
      });
      const executedVersions = new Set(executed.map(e => e.version));

      console.log('\n--- Applied Migrations ---');
      if (executed.length === 0) {
        console.log('No migrations recorded yet.');
      } else {
        executed.forEach(m => {
          console.log(`[✔] ${m.version} - ${m.name} (executed at: ${m.executed_at}, duration: ${m.execution_time_ms || 0}ms)`);
        });
      }

      console.log('\n--- Pending Migrations ---');
      const pending = MIGRATIONS.filter(m => !executedVersions.has(m.version));
      if (pending.length === 0) {
        console.log('No pending migrations.');
      } else {
        pending.forEach(m => {
          console.log(`[ ] ${m.version} - ${m.name}`);
        });
      }
      console.log('');

      const latestExecutedVersion = executed.length > 0 ? executed[executed.length - 1].version : '000';
      const versionComparison = compareSchemaVersions(latestExecutedVersion, REQUIRED_SCHEMA_VERSION);
      console.log(`[DB CLI] Current recorded version: ${latestExecutedVersion} | Required version: ${REQUIRED_SCHEMA_VERSION}`);

      if (requireDb && (!versionComparison.compatible || pending.length > 0)) {
        console.error(`[DB CLI Error] Database migration check failed: ${pending.length} pending migration(s) detected. Current: ${latestExecutedVersion}, Required: ${REQUIRED_SCHEMA_VERSION}`);
        process.exit(1);
      }
    } else if (command === 'migrate') {
      console.log('[DB CLI] Executing versioned schema migrations with transactional Pool locking...');
      try {
        const hasTenants = await sql`SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenants' LIMIT 1;`;
        const hasStoreConfig = await sql`SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'store_config' LIMIT 1;`;
        const hasSystemUidCol = await sql`SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tenants' AND column_name = 'system_uid' LIMIT 1;`;
        if (hasTenants.length > 0 && hasStoreConfig.length > 0 && hasSystemUidCol.length > 0) {
          const needsDef = await sql`
            SELECT 1 FROM store_config
            WHERE tenant_id IS NULL OR TRIM(tenant_id) IN ('', 'default', 'default-tenant', 'TNT-DEF-001')
            LIMIT 1;
          `;
          const hasDefTenant = await sql`
            SELECT id FROM tenants WHERE id = 'TNT-DEF-001' OR system_uid = 'TNT-DEF-001' LIMIT 1;
          `;
          if (needsDef.length > 0 && hasDefTenant.length === 0) {
            const legacyDef = await sql`SELECT id FROM tenants WHERE id IN ('default-tenant', 'default') LIMIT 1;`;
            if (legacyDef.length > 0) {
              await sql`UPDATE tenants SET system_uid = 'TNT-DEF-001' WHERE id = ${legacyDef[0].id};`;
              console.log(`[DB CLI] Linked legacy tenant '${legacyDef[0].id}' system_uid -> 'TNT-DEF-001'.`);
            } else {
              const trialEnds = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
              await sql`
                INSERT INTO tenants (id, system_uid, name, plan_type, trial_ends_at)
                VALUES ('TNT-DEF-001', 'TNT-DEF-001', 'Ceylon Organics Store', 'free_trial', ${trialEnds})
                ON CONFLICT (id) DO NOTHING;
              `;
              console.log('[DB CLI] Provisioned canonical default tenant TNT-DEF-001.');
            }
          }
        }
      } catch (recErr: any) {
        console.warn('[DB CLI] Canonical default tenant pre-check note:', recErr?.message || recErr);
      }
      const result = await runMigrations(sql, { pool });
      console.log(`[DB CLI] Migration complete! Applied ${result.applied} migration(s). Current version: ${result.currentVersion}`);

      if (!schemaOnly) {
        const seedRes = await seedNeonRelationalTables(sql, INITIAL_DATABASE, {
          force: false,
          schemaUpToDate: true
        });
        if (seedRes.skipped) {
          console.log(`[DB CLI] Seed check: ${seedRes.reason}`);
        } else {
          console.log('[DB CLI] Baseline relational data seeded for empty database:', seedRes.insertedCounts);
        }
      }
    } else if (command === 'seed') {
      console.log(`[DB CLI] Executing relational database seed (force=${forceSeed})...`);
      const seedRes = await seedNeonRelationalTables(sql, INITIAL_DATABASE, {
        force: forceSeed,
        schemaUpToDate: true
      });
      if (seedRes.skipped) {
        console.log(`[DB CLI] Seed skipped: ${seedRes.reason}`);
      } else {
        console.log('[DB CLI] Relational database seed completed:', seedRes.insertedCounts);
      }
    } else if (command === 'bootstrap') {
      console.log('[DB CLI] Running full schema migration, idempotent seed, and IAM env bootstrap...');
      const migResult = await runMigrations(sql, { pool });
      console.log(`[DB CLI] Schema version: ${migResult.currentVersion} (${migResult.applied} newly applied)`);

      const seedRes = await seedNeonRelationalTables(sql, INITIAL_DATABASE, {
        force: false,
        schemaUpToDate: true
      });
      if (seedRes.skipped) {
        console.log(`[DB CLI] Seed skipped cleanly: ${seedRes.reason}`);
      } else {
        console.log('[DB CLI] Seeded empty relational tables:', seedRes.insertedCounts);
      }

      const iamRes = await syncEnvCredentialOverrides(sql, process.env, { forceCheckDb: true });
      console.log('[DB CLI] IAM env override sync complete:', {
        syncedSpecs: iamRes.syncedSpecs,
        reconciledCount: iamRes.reconciledFactoryDefaults?.length || 0
      });
    } else if (command === 'provision') {
      console.log('[DB CLI] Running migrations before provisioning new vendor installation...');
      await runMigrations(sql, { pool });

      const tenantId = readCliFlag(filteredArgs, '--tenant-id') || process.env.MERCHANT_TENANT_ID || process.env.TENANT_ID;
      const storeName = readCliFlag(filteredArgs, '--name');
      const planType = readCliFlag(filteredArgs, '--plan') || process.env.STORE_PLAN || process.env.WEB_SETUP_TIER;
      const adminEmail = readCliFlag(filteredArgs, '--admin-email') || process.env.MERCHANT_ADMIN_EMAIL;
      const adminPassword = readCliFlag(filteredArgs, '--admin-password') || process.env.MERCHANT_ADMIN_PASSWORD;
      const adminName = readCliFlag(filteredArgs, '--admin-name');

      const result = await provisionNewVendorInstallation(
        {
          tenantId,
          storeName,
          planType,
          merchantAdmin: adminEmail
            ? {
                email: adminEmail,
                name: adminName,
                initialPassword: adminPassword,
                mustChangePassword: true
              }
            : undefined,
          actorId: 'CLI_PROVISION'
        },
        sql,
        pool
      );

      if (!result.success) {
        console.error(`[DB CLI Provision Error] (${result.code || 'ERROR'}): ${result.error}`);
        process.exit(1);
      }
      console.log(`[DB CLI] Provisioned vendor tenant '${result.tenantId}' with onboarding_status = '${result.onboardingStatus}' (plan: ${result.planType}).`);
    } else {
      console.error(`[DB CLI] Unknown command: ${command}. Use 'status', 'migrate', 'seed', 'bootstrap', or 'provision'.`);
      process.exit(1);
    }
  } catch (err: any) {
    const safeMsg = String(err?.message || err || 'Unknown error').replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***@***');
    console.error('[DB CLI Error]:', safeMsg);
    process.exit(1);
  } finally {
    if (pool) {
      await pool.end().catch(() => {});
    }
  }
}

main();
