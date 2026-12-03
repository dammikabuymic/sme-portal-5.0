import { logSanitizedEvent } from '../../kernel';
import { hashPassword, verifyPassword } from './iamCrypto';
import { failedLoginAttempts } from './iamMemoryStore';
import { clearDistributedRateLimit } from '../../security/rateLimiter';
import {
  CANONICAL_DEFAULT_TENANT_ID,
  ID_PREFIX,
  generateDeterministicSystemId,
  generateRawUuid
} from '../../../utils/idGenerator';
import {
  type EnvCredentialSpec,
  computeEnvCredentialFingerprint,
  isEnvPasswordInDbHistory
} from './iamEnvOverrideSpecs';
import { hasAnyFactoryDefaultPasswordHash } from './iamDefaultCredentialGuard';

export interface PostgresEnvOverrideParams {
  sql: any;
  specs: EnvCredentialSpec[];
  combinedDigest: string;
  forceOverwrite: boolean;
  forceOverwritePasswords?: boolean;
  targetSpecKeys?: EnvCredentialSpec['specKey'][];
  mustChangePasswordOnOverwrite?: boolean;
  completedForceDigests: Set<string>;
  syncedSpecs: string[];
  suppressedLegacyEmails: string[];
  skippedSpecs: string[];
}

export async function syncPostgresEnvCredentialOverrides(params: PostgresEnvOverrideParams): Promise<boolean> {
  const {
    sql,
    specs,
    combinedDigest,
    forceOverwrite,
    forceOverwritePasswords,
    targetSpecKeys,
    mustChangePasswordOnOverwrite,
    completedForceDigests,
    syncedSpecs,
    suppressedLegacyEmails,
    skippedSpecs
  } = params;

  const mustChangeFlag = mustChangePasswordOnOverwrite !== undefined ? Boolean(mustChangePasswordOnOverwrite) : true;

  const tableRows = await sql`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN ('users', 'system_configuration', 'customers', 'staff', 'tenants');
  `;
  const tableList = Array.isArray(tableRows) ? tableRows : [];
  if (tableList.length === 0) {
    skippedSpecs.push(...specs.map((s) => s.specKey));
    return false;
  }
  const hasNamedTables = tableList.some((r: any) => typeof r?.table_name === 'string');
  const tableSet = new Set(tableList.map((r: any) => String(r?.table_name || '')));
  if (hasNamedTables && !tableSet.has('users')) {
    skippedSpecs.push(...specs.map((s) => s.specKey));
    return false;
  }
  const hasConfigTable = hasNamedTables ? tableSet.has('system_configuration') : true;
  const hasCustomersTable = hasNamedTables ? tableSet.has('customers') : true;
  const hasStaffTable = hasNamedTables ? tableSet.has('staff') : false;
  const hasTenantsTable = hasNamedTables ? tableSet.has('tenants') : false;

  const storedFpMap = new Map<string, string>();
  if (hasConfigTable) {
    try {
      const configKeys = specs.flatMap((s) => [
        s.configKey,
        `${s.configKey}_FORCED`,
        `${s.configKey}_CONSUMED`,
        s.lastSyncedEmailConfigKey
      ]);
      const fpRows = await sql`
        SELECT config_key, config_value FROM system_configuration
        WHERE config_key = ANY(${configKeys});
      `;
      if (Array.isArray(fpRows)) {
        for (const row of fpRows) {
          if (row?.config_key) {
            storedFpMap.set(String(row.config_key), String(row.config_value || ''));
          }
        }
      }
    } catch (err: any) {
      if (!String(err?.message || '').toLowerCase().includes('does not exist')) {
        console.warn('[IAMEnvOverridePostgres] Config fingerprint read warning:', err?.message || err);
      }
    }
  }

  const ensuredCustomTenants = new Set<string>();

  for (const spec of specs) {
    if (targetSpecKeys && targetSpecKeys.length > 0 && !targetSpecKeys.includes(spec.specKey)) {
      skippedSpecs.push(spec.specKey);
      continue;
    }

    if (!spec.envEmail && !spec.envPassword) {
      skippedSpecs.push(spec.specKey);
      continue;
    }

    if (spec.isCustomTenant && hasTenantsTable && !ensuredCustomTenants.has(spec.tenantId)) {
      ensuredCustomTenants.add(spec.tenantId);
      const trialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      try {
        await sql`
          INSERT INTO tenants (id, system_uid, name, plan_type, status, trial_ends_at)
          VALUES (${spec.tenantId}, ${spec.tenantId}, ${`Merchant Store (${spec.tenantId})`}, 'free_trial', 'active', ${trialEndsAt})
          ON CONFLICT (id) DO NOTHING;
        `;
      } catch {
        try {
          await sql`
            INSERT INTO tenants (id, name, trial_ends_at)
            VALUES (${spec.tenantId}, ${`Merchant Store (${spec.tenantId})`}, ${trialEndsAt})
            ON CONFLICT (id) DO NOTHING;
          `;
        } catch {}
      }
    }

    const { targetEmail, currentFp } = await computeEnvCredentialFingerprint(spec);

    const storedFp = storedFpMap.get(spec.configKey) ?? null;
    const storedForceFp = storedFpMap.get(`${spec.configKey}_FORCED`) ?? null;
    const storedConsumedFp = storedFpMap.get(`${spec.configKey}_CONSUMED`) ?? null;
    const lastSyncedEmail = storedFpMap.get(spec.lastSyncedEmailConfigKey)?.trim().toLowerCase() || null;
    const forceAlreadyApplied = completedForceDigests.has(combinedDigest);
    const specEffectiveForce = Boolean(forceOverwritePasswords) || (forceOverwrite && !forceAlreadyApplied);

    let linkedTestEmail: string | null = null;
    if (!spec.isCustomTenant && spec.specKey === 'STAFF' && hasStaffTable) {
      try {
        const emptyArr: string[] = [];
        const staffSeedRows = await sql`
          SELECT id, email FROM staff
          WHERE id = ${'STF-MGR-0002'}
             OR LOWER(TRIM(email)) = ANY(${emptyArr})
          LIMIT 1;
        `;
        if (Array.isArray(staffSeedRows) && staffSeedRows[0]?.email) {
          linkedTestEmail = String(staffSeedRows[0].email).trim().toLowerCase();
        }
      } catch {}
    } else if (!spec.isCustomTenant && spec.specKey === 'FIRST_CUSTOMER' && hasCustomersTable) {
      try {
        const emptyArr: string[] = [];
        const custSeedRows = await sql`
          SELECT id, email FROM customers
          WHERE id = ${spec.canonicalCustomerId || 'CST-CMB-0004'}
             OR LOWER(TRIM(email)) = ANY(${emptyArr})
          LIMIT 1;
        `;
        if (Array.isArray(custSeedRows) && custSeedRows[0]?.email) {
          linkedTestEmail = String(custSeedRows[0].email).trim().toLowerCase();
        }
      } catch {}
    }

    const trackedPreviousEmails = Array.from(
      new Set(
        [lastSyncedEmail, linkedTestEmail]
          .filter((em): em is string => Boolean(em && em !== targetEmail && !em.endsWith('@suppressed.invalid')))
      )
    );
    const trackedPreviousEmailSet = new Set(trackedPreviousEmails);

    const matchIds = [spec.canonicalUserId, ...spec.legacyUserIds];
    const matchEmails = Array.from(new Set([targetEmail, ...spec.legacyEmails, ...trackedPreviousEmails]));
    const existingRows = await sql`
      SELECT id, tenant_id, email, name, role, password_hash, must_change_password, is_active,
             failed_login_attempts, locked_until
      FROM users
      WHERE id = ANY(${matchIds})
         OR LOWER(TRIM(email)) = ANY(${matchEmails});
    `;

    if (spec.isCustomTenant) {
      const crossTenantConflict = (Array.isArray(existingRows) ? existingRows : []).find(
        (r: any) =>
          String(r.email || '').trim().toLowerCase() === targetEmail &&
          String(r.tenant_id || '').trim().toUpperCase() !== spec.tenantId
      );
      if (crossTenantConflict) {
        logSanitizedEvent(
          'warn',
          'iam_env_override_cross_tenant_email_conflict',
          `Skipped creating ${spec.role} for custom tenant ${spec.tenantId} because email belongs to tenant ${crossTenantConflict.tenant_id}`,
          { specKey: spec.specKey, tenantId: spec.tenantId, role: spec.role }
        );
        skippedSpecs.push(spec.specKey);
        continue;
      }
    }

    const tenantAliases =
      spec.tenantId === CANONICAL_DEFAULT_TENANT_ID
        ? [CANONICAL_DEFAULT_TENANT_ID, 'default-tenant', 'default', 'test', 'test-tenant']
        : [spec.tenantId];
    const tenantAliasSet = new Set(tenantAliases.map((t) => t.toLowerCase()));

    let roleScopedRows: any[] = [];
    if (spec.specKey === 'SUPERADMIN') {
      try {
        const r = await sql`
          SELECT id, tenant_id, email, name, role, password_hash, must_change_password, is_active,
                 failed_login_attempts, locked_until
          FROM users
          WHERE LOWER(TRIM(role)) = 'superadmin';
        `;
        if (Array.isArray(r)) roleScopedRows = r;
      } catch {}
    } else if (spec.specKey === 'MERCHANT_ADMIN') {
      try {
        const r = await sql`
          SELECT id, tenant_id, email, name, role, password_hash, must_change_password, is_active,
                 failed_login_attempts, locked_until
          FROM users
          WHERE LOWER(TRIM(role)) IN ('merchantadmin', 'admin')
            AND tenant_id = ANY(${tenantAliases});
        `;
        if (Array.isArray(r)) roleScopedRows = r;
      } catch {}
    }

    const candidateMap = new Map<string, any>();
    for (const r of [...(Array.isArray(existingRows) ? existingRows : []), ...roleScopedRows]) {
      if (!r?.id || candidateMap.has(String(r.id))) continue;
      if (spec.isCustomTenant) {
        const rTenantLower = String(r.tenant_id || '').trim().toLowerCase();
        if (r.id !== spec.canonicalUserId && !tenantAliasSet.has(rTenantLower)) {
          continue;
        }
      }
      candidateMap.set(String(r.id), r);
    }
    const candidates: any[] = Array.from(candidateMap.values());

    const roleMatchesSpec = (rawRole: any): boolean => {
      const rl = String(rawRole || '').trim().toLowerCase();
      return rl === spec.role.toLowerCase() || (spec.role === 'MerchantAdmin' && rl === 'admin');
    };

    const targetRow = candidates.find(
      (r) =>
        String(r.email || '').trim().toLowerCase() === targetEmail &&
        (Boolean(r.is_active) || specEffectiveForce) &&
        roleMatchesSpec(r.role)
    );

    const isLegacyOrReplacedRow = (r: any): boolean => {
      const em = String(r.email || '').trim().toLowerCase();
      if (em === targetEmail) return false;
      if (r.is_active === false || em.endsWith('@suppressed.invalid')) return false;
      if (
        spec.legacyEmails.includes(em) ||
        spec.legacyUserIds.includes(r.id) ||
        r.id === spec.canonicalUserId ||
        trackedPreviousEmailSet.has(em)
      ) {
        return true;
      }
      const rl = String(r.role || '').trim().toLowerCase();
      if (spec.specKey === 'SUPERADMIN' && rl === 'superadmin') return true;
      if (spec.specKey === 'MERCHANT_ADMIN' && (rl === 'merchantadmin' || rl === 'admin')) return true;
      return false;
    };

    const conflictingLegacyRows = candidates.filter(isLegacyOrReplacedRow);

    const holdsFactoryDefault = Boolean(
      targetRow &&
      spec.envPassword &&
      (await hasAnyFactoryDefaultPasswordHash(String(targetRow.password_hash || ''), spec.role)) &&
      !(await verifyPassword(spec.envPassword, String(targetRow.password_hash || '')))
    );

    const isUserOwnedDbPassword = Boolean(targetRow && targetRow.must_change_password === false && !holdsFactoryDefault);
    if (isUserOwnedDbPassword && !forceOverwritePasswords) {
      const stillUsingInitialEnvPass = Boolean(
        spec.envPassword &&
        (await verifyPassword(spec.envPassword, String(targetRow.password_hash || ''))) &&
        storedConsumedFp !== currentFp
      );
      if (stillUsingInitialEnvPass) {
        await sql`
          UPDATE users
          SET must_change_password = TRUE,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${targetRow.id};
        `;
        syncedSpecs.push(spec.specKey);
        continue;
      }

      const envPasswordVerifiedChanged =
        !spec.envPassword ||
        storedConsumedFp === currentFp ||
        (await isEnvPasswordInDbHistory(sql, targetRow.id, spec.envPassword));

      if (conflictingLegacyRows.length === 0 && envPasswordVerifiedChanged) {
        if (hasConfigTable && (storedConsumedFp !== currentFp || storedFp !== currentFp)) {
          try {
            const consumedKey = `${spec.configKey}_CONSUMED`;
            const consumedCfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, consumedKey);
            await sql`
              INSERT INTO system_configuration (id, config_key, config_value, last_updated)
              VALUES (${consumedCfgId}, ${consumedKey}, ${currentFp}, CURRENT_TIMESTAMP)
              ON CONFLICT (config_key) DO UPDATE
              SET config_value = ${currentFp}, last_updated = CURRENT_TIMESTAMP;
            `;
            const cfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, spec.configKey);
            await sql`
              INSERT INTO system_configuration (id, config_key, config_value, last_updated)
              VALUES (${cfgId}, ${spec.configKey}, ${currentFp}, CURRENT_TIMESTAMP)
              ON CONFLICT (config_key) DO UPDATE
              SET config_value = ${currentFp}, last_updated = CURRENT_TIMESTAMP;
            `;
          } catch {}
        }
        skippedSpecs.push(spec.specKey);
        continue;
      }
    }

    if (!specEffectiveForce && !holdsFactoryDefault && storedFp === currentFp && targetRow && conflictingLegacyRows.length === 0) {
      const envMatchesCurrent = !spec.envPassword || (await verifyPassword(spec.envPassword, String(targetRow.password_hash || '')));
      const envChangedAndOwned =
        targetRow.must_change_password === false &&
        Boolean(spec.envPassword) &&
        (storedConsumedFp === currentFp || (await isEnvPasswordInDbHistory(sql, targetRow.id, spec.envPassword)));
      if (envMatchesCurrent || envChangedAndOwned) {
        skippedSpecs.push(spec.specKey);
        continue;
      }
    }

    const primaryRow =
      candidates.find((r) => r.id === spec.canonicalUserId) ||
      candidates.find((r) => String(r.email || '').trim().toLowerCase() === targetEmail) ||
      candidates.find((r) => spec.legacyUserIds.includes(r.id)) ||
      candidates.find((r) => spec.legacyEmails.includes(String(r.email || '').trim().toLowerCase())) ||
      candidates.find((r) => trackedPreviousEmailSet.has(String(r.email || '').trim().toLowerCase())) ||
      candidates.find((r) => isLegacyOrReplacedRow(r)) ||
      null;

    for (const other of candidates) {
      if (primaryRow && other.id === primaryRow.id) continue;
      const otherEmail = String(other.email || '').trim().toLowerCase();
      const shouldSuppress = otherEmail === targetEmail || isLegacyOrReplacedRow(other);
      if (!shouldSuppress) continue;

      let deleted = false;
      try {
        await sql`DELETE FROM users WHERE id = ${other.id};`;
        deleted = true;
      } catch {
        deleted = false;
      }
      if (!deleted) {
        const scramble = await hashPassword(`${generateRawUuid()}-${generateRawUuid()}`);
        const suppressedAddr = `suppressed+${String(other.id).toLowerCase()}@suppressed.invalid`;
        await sql`
          UPDATE users
          SET email = ${suppressedAddr},
              password_hash = ${scramble},
              must_change_password = TRUE,
              is_active = FALSE,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${other.id};
        `;
      }
      if (otherEmail && otherEmail !== targetEmail) {
        suppressedLegacyEmails.push(otherEmail);
      }
    }

    if (primaryRow) {
      const oldEmail = String(primaryRow.email || '').trim().toLowerCase();
      if (oldEmail && oldEmail !== targetEmail) {
        suppressedLegacyEmails.push(oldEmail);
      }
    }

    const finalHash = spec.envPassword
      ? await hashPassword(spec.envPassword)
      : (primaryRow?.password_hash || await hashPassword(`Boot#${generateRawUuid().replace(/-/g, '').slice(0, 14)}!`));

    if (primaryRow) {
      await sql`
        UPDATE users
        SET email = ${targetEmail},
            role = ${spec.role},
            password_hash = ${finalHash},
            must_change_password = ${mustChangeFlag},
            tenant_id = ${spec.tenantId},
            password_changed_at = CURRENT_TIMESTAMP,
            password_expires_at = NULL,
            failed_login_attempts = 0,
            locked_until = NULL,
            is_active = TRUE,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${primaryRow.id};
      `;
    } else {
      await sql`
        INSERT INTO users (
          id, tenant_id, email, name, role, password_hash,
          must_change_password, password_changed_at, password_expires_at,
          failed_login_attempts, locked_until, is_active
        )
        VALUES (
          ${spec.canonicalUserId}, ${spec.tenantId}, ${targetEmail}, ${spec.defaultName}, ${spec.role}, ${finalHash},
          ${mustChangeFlag}, CURRENT_TIMESTAMP, NULL,
          0, NULL, TRUE
        )
        ON CONFLICT (id) DO UPDATE
        SET tenant_id = EXCLUDED.tenant_id,
            email = EXCLUDED.email,
            role = EXCLUDED.role,
            password_hash = EXCLUDED.password_hash,
            must_change_password = ${mustChangeFlag},
            password_changed_at = CURRENT_TIMESTAMP,
            password_expires_at = NULL,
            failed_login_attempts = 0,
            locked_until = NULL,
            is_active = TRUE,
            updated_at = CURRENT_TIMESTAMP;
      `;
    }

    if ((spec.specKey === 'MERCHANT_ADMIN' || spec.specKey === 'STAFF') && hasStaffTable) {
      const staffMatchId = spec.isCustomTenant
        ? generateDeterministicSystemId(ID_PREFIX.STAFF, `${spec.specKey}:${spec.tenantId}`, spec.specKey === 'MERCHANT_ADMIN' ? 'ADM' : 'MGR')
        : (spec.specKey === 'MERCHANT_ADMIN' ? 'STF-ADM-0001' : 'STF-MGR-0002');
      try {
        const staffRows = await sql`
          SELECT id, tenant_id, email FROM staff
          WHERE id = ${staffMatchId}
             OR LOWER(TRIM(email)) = ANY(${matchEmails})
          LIMIT 5;
        `;
        const scopedStaffRows = Array.isArray(staffRows)
          ? staffRows.filter((s: any) => {
              if (s.id === staffMatchId) return true;
              const st = String(s.tenant_id || '').trim().toLowerCase();
              return !spec.isCustomTenant ? (!st || tenantAliasSet.has(st)) : st === spec.tenantId.toLowerCase();
            })
          : [];
        const targetStaff = scopedStaffRows.find((s: any) => s.id === staffMatchId) || scopedStaffRows[0] || null;
        if (targetStaff) {
          await sql`
            UPDATE staff
            SET email = ${targetEmail},
                active = TRUE,
                is_active = TRUE
            WHERE id = ${targetStaff.id};
          `;
          for (const extraStaff of scopedStaffRows) {
            if (extraStaff?.id && extraStaff.id !== targetStaff.id) {
              await sql`
                UPDATE staff
                SET active = FALSE,
                    is_active = FALSE
                WHERE id = ${extraStaff.id};
              `;
            }
          }
        }
      } catch {}
    }

    if (spec.specKey === 'FIRST_CUSTOMER' && hasCustomersTable) {
      const custId = spec.canonicalCustomerId || 'CST-CMB-0004';
      try {
        const custRows = await sql`
          SELECT id, tenant_id, email FROM customers
          WHERE id = ${custId}
             OR LOWER(TRIM(email)) = ANY(${matchEmails})
          LIMIT 2;
        `;
        const scopedCustRows = Array.isArray(custRows)
          ? custRows.filter((c: any) => {
              if (c.id === custId) return true;
              const ct = String(c.tenant_id || '').trim().toLowerCase();
              return !spec.isCustomTenant ? (!ct || tenantAliasSet.has(ct)) : ct === spec.tenantId.toLowerCase();
            })
          : [];
        const targetCust = scopedCustRows.find((c: any) => c.id === custId) || scopedCustRows[0] || null;
        if (targetCust) {
          await sql`
            UPDATE customers
            SET email = ${targetEmail}
            WHERE id = ${targetCust.id};
          `;
        } else {
          await sql`
            INSERT INTO customers (id, tenant_id, name, first_name, surname, email, phone, address, wishlist, risk_score, is_blacklisted, created_at)
            VALUES (
              ${custId}, ${spec.tenantId}, ${spec.defaultName},
              ${spec.defaultFirstName || 'Anura'}, ${spec.defaultSurname || 'Wijesinghe'},
              ${targetEmail}, '0771234567', 'Colombo, Sri Lanka', '[]'::jsonb, 4, false, CURRENT_TIMESTAMP
            )
            ON CONFLICT (id) DO NOTHING;
          `;
        }
      } catch {}
    }

    if (hasConfigTable) {
      try {
        const cfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, spec.configKey);
        await sql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${cfgId}, ${spec.configKey}, ${currentFp}, CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO UPDATE
          SET id = COALESCE(system_configuration.id, EXCLUDED.id),
              config_value = ${currentFp},
              last_updated = CURRENT_TIMESTAMP;
        `;
        const emailCfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, spec.lastSyncedEmailConfigKey);
        await sql`
          INSERT INTO system_configuration (id, config_key, config_value, last_updated)
          VALUES (${emailCfgId}, ${spec.lastSyncedEmailConfigKey}, ${targetEmail}, CURRENT_TIMESTAMP)
          ON CONFLICT (config_key) DO UPDATE
          SET id = COALESCE(system_configuration.id, EXCLUDED.id),
              config_value = ${targetEmail},
              last_updated = CURRENT_TIMESTAMP;
        `;
        if (specEffectiveForce) {
          const forcedCfgId = generateDeterministicSystemId(ID_PREFIX.CONFIG, `${spec.configKey}_FORCED`);
          await sql`
            INSERT INTO system_configuration (id, config_key, config_value, last_updated)
            VALUES (${forcedCfgId}, ${`${spec.configKey}_FORCED`}, ${currentFp}, CURRENT_TIMESTAMP)
            ON CONFLICT (config_key) DO UPDATE
            SET id = COALESCE(system_configuration.id, EXCLUDED.id),
                config_value = ${currentFp},
                last_updated = CURRENT_TIMESTAMP;
          `;
        }
      } catch (err: any) {
        if (!String(err?.message || '').toLowerCase().includes('does not exist')) {
          console.warn('[IAMEnvOverridePostgres] Failed to persist env fingerprint:', err?.message || err);
        }
      }
    }

    const emailsToClear = new Set([...matchEmails, ...suppressedLegacyEmails]);
    for (const em of emailsToClear) {
      failedLoginAttempts.delete(em);
      await clearDistributedRateLimit(`rl:login-email:${em}`).catch(() => {});
    }

    syncedSpecs.push(spec.specKey);
    logSanitizedEvent(
      'info',
      'iam_env_credential_override_applied',
      `Applied environment credential override for ${spec.role} (${spec.canonicalUserId}) in tenant ${spec.tenantId} with first-login password change required`,
      { specKey: spec.specKey, role: spec.role, tenantId: spec.tenantId }
    );
  }

  return true;
}
