# Security Summary

**Reviewed Files**: 15
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Build-Time Default Credential Persistence | `src/server/services/iam/iamEnvOverridePostgres.ts`, `src/server/services/iam/iamEnvOverrideMemory.ts` | 127, 64 | During build or startup credential sync, existing user accounts with `must_change_password = FALSE` or a matching environment fingerprint were skipped even if their `password_hash` still verified against a factory default password or used the legacy `'Admin'` role. | Critical | Fixed | Added `holdsFactoryDefault` detection (`hasAnyFactoryDefaultPasswordHash`) before all skip branches and normalized legacy `'Admin'` role matching so environment-secret passwords always overwrite factory defaults and enforce first-login change. |
| Case-3 Password Revert on Login | `src/server/services/iam/iamAuthOps.ts` | 54, 162 | When a user changed their password after logging in with a factory default (or without an environment password in `password_history`), a subsequent login attempt using the configured environment password triggered Case 3 overwrite, reverting the saved personal password in PostgreSQL back to the environment password. | Critical | Fixed | Replaced the history-only check in Case 3 with `isEnvCredentialAlreadyConsumed`, which blocks overwrite whenever the user has completed setup (`must_change_password = FALSE` and no factory default hash) and the active environment fingerprint matches `system_configuration` or in-memory state. |
| Stale Fingerprint Overwrite Protection | `src/server/services/iam/iamEnvOverridePostgres.ts`, `src/server/services/iam/iamEnvOverrideMemory.ts` | 154, 81 | Superseded password-history checks only ran when the stored fingerprint was `null`, allowing a stale or mismatched fingerprint to overwrite a user's personal password back to an already-used environment credential on subsequent syncs. | High | Fixed | Extended superseded-history checking for user-owned accounts during normal syncs regardless of stale fingerprint values, preventing reverts to previously superseded environment secrets. |
| Non-Atomic Password Update & Missing Verification | `src/server/services/iam/iamPasswordOps.ts`, `src/server/services/iam/iamForgotComplete.ts`, `src/server/modules/auth/authTokenLifecycleRoutes.ts` | 160, 123, 40 | Password updates passed raw JavaScript `Date` objects for `password_expires_at`, ran history insert and user update outside a transaction without verifying persisted rows, and checked `if (sql)` without `isUseNeon()` in `/change-password`. | High | Fixed | Serialized `password_expires_at` to ISO strings, executed history archival and user updates inside `sql.transaction` where supported, added fail-closed PostgreSQL read-back verification (`password_hash` and `must_change_password = FALSE`), and aligned `isUseNeon()` / deterministic query ordering across auth routes. |
| Missing Request Secret Context & Staff Aliases | `src/server/modules/onboarding/onboardingInviteRoutes.ts`, `src/server/core/knownSecretsSchema.ts` | 332, 60 | Vendor onboarding activation stamped the env fingerprint without passing `reqEnv` (causing Cloudflare Workers runtime requests to stamp a `NO_PASS` fingerprint and revert on the next login), and `STAFF_EMAIL` / `STAFF_PASSWORD` aliases were omitted from `KNOWN_SECRETS_SCHEMA`. | High | Fixed | Passed `reqEnv` to `stampEnvOverrideFingerprintForUser` during onboarding password activation and registered `STAFF_EMAIL` / `STAFF_PASSWORD` and their aliases in `KNOWN_SECRETS_SCHEMA`. |
| Silent Build Bootstrap IAM Failures | `scripts/cloudflare-db-bootstrap.ts` | 97 | Build-time `executeIamSync` attached `.catch(...)` that swallowed database errors and exited cleanly even if environment credential overrides failed to write. | Medium | Fixed | Removed the error-swallowing `.catch(...)` handler so IAM bootstrap errors propagate and fail strict builds instead of leaving factory default passwords active. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Parameterized Database Queries | `src/server/services/iam/iamPasswordOps.ts`, `iamAuthOps.ts`, `iamEnvOverridePostgres.ts` | All authentication, password history, fingerprint, and user update queries use Neon tagged template parameterization (`sql\`...\``) with zero string interpolation. |
| Password Hashing & Complexity | `src/server/services/iam/iamCrypto.ts`, `iamPasswordPolicy.ts`, `iamDefaultCredentialGuard.ts` | Uses PBKDF2-SHA256 hashing with per-user salts, rejects factory defaults and 1-year password reuse, and enforces complexity rules on server and client. |
| Secret Isolation & Constant-Time Check | `src/server/core/secretLoaderHelpers.ts`, `iamEnvOverrideSpecs.ts` | Environment credentials are resolved server-side via `createRequestSecrets`, masked in logs, and verified against environment secrets using SHA-256 constant-time digest comparison (`constantTimeSecretMatch`). |
| Access Control & Session Guards | `src/server/modules/auth/authSessionRoutes.ts`, `authTokenLifecycleRoutes.ts`, `src/services/authService.ts` | Protected routes enforce valid HS256 JWT verification, portal-scope matching, `403 MUST_CHANGE_PASSWORD` blocking prior to first-login completion, and immediate token revocation on password change or lockout. |
| Dependency Security Audit | `package.json` | Read-only production audit (`npm audit --omit=dev --audit-level=high`) flagged 8 transitive vulnerabilities (`body-parser`, `nanoid`, `postcss`, `protobufjs`, `proxy-addr`, `qs`, `source-map-js`, `vite`); kept read-only without unrequested major dependency upgrades. |

---

## PoC Verification

### 1. Build-Time Environment Secret Overwrite Bypass on Existing Default Accounts

#### Summary
| Field | Value |
|---|---|
| Issue Type | Bootstrap / Default Credential Persistence |
| Impact | Critical |
| Affected File | `src/server/services/iam/iamEnvOverridePostgres.ts:127`, `scripts/cloudflare-db-bootstrap.ts:97` |
| Test Scenario | Run `runBuildDatabaseBootstrap` against a PostgreSQL database containing all 4 canonical accounts with factory default passwords (`SuperAdmin@2026!`, `Admin@2026!`, `Staff@2026!`, `Customer@2026!`), `must_change_password = false`, legacy `'Admin'` role, and stale `ENV_OVERRIDE_FP_*` config entries while setting environment override passwords. |

#### How It Was Fixed
`syncPostgresEnvCredentialOverrides` now evaluates `holdsFactoryDefault` via `hasAnyFactoryDefaultPasswordHash` before checking `must_change_password` or cached fingerprints, normalizes legacy `'Admin'` roles to `'MerchantAdmin'`, and `runBuildDatabaseBootstrap` propagates IAM sync errors instead of suppressing them.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `runBuildDatabaseBootstrap` (`scripts/cloudflare-db-bootstrap.ts:97`) executes migrations, baseline seed, and `syncEnvCredentialOverrides(sql, env, { forceCheckDb: true })`. | Env credential specs load for all 4 roles (including `STAFF_PASSWORD` / `MERCHANT_STAFF_PASSWORD` aliases). |
| 2 | `syncPostgresEnvCredentialOverrides` (`src/server/services/iam/iamEnvOverridePostgres.ts:127`) checks `hasAnyFactoryDefaultPasswordHash(targetRow.password_hash, spec.role)`. | `holdsFactoryDefault` evaluates to `true`; all skip shortcuts are bypassed. |
| 3 | `UPDATE users` (`src/server/services/iam/iamEnvOverridePostgres.ts:242`) writes hashed env-secret passwords, normalizes role, sets `must_change_password = TRUE`, and stamps `ENV_OVERRIDE_FP_*`. | **Handled Safely** — All 4 factory default passwords are overwritten and rejected on authentication (`CF-DEPLOY-5`). |

---

### 2. First-Login Password Change Revert via Case-3 Env Probe & Missing Fingerprint Context

#### Summary
| Field | Value |
|---|---|
| Issue Type | Authentication Lifecycle / Credential Revert Vulnerability |
| Impact | Critical |
| Affected File | `src/server/services/iam/iamAuthOps.ts:54`, `src/server/services/iam/iamPasswordOps.ts:160`, `src/server/modules/onboarding/onboardingInviteRoutes.ts:332` |
| Test Scenario | User logs in with default (`Admin@2026!`) or env-secret credentials, completes `POST /api/v1/auth/change-password`, and an attacker or tester subsequently submits the prior/env password to `POST /api/v1/auth/login` (including with `password_history` cleared and across simulated isolate restarts). |

#### How It Was Fixed
`changePassword` persists `password_history` and `users` updates atomically, verifies the updated `password_hash` and `must_change_password = FALSE` via database read-back, stamps the environment fingerprint with `contextEnv`, and `authenticateUser` Case 3 calls `isEnvCredentialAlreadyConsumed` so consumed/stamped credentials can never overwrite a saved personal password.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User submits `POST /api/v1/auth/change-password` (`src/server/modules/auth/authTokenLifecycleRoutes.ts:15` -> `iamPasswordOps.ts:160`). | History archival and `users` update persist atomically with read-back verification (`must_change_password = FALSE`) and `stampEnvOverrideFingerprintForUser(..., contextEnv)`. |
| 2 | Subsequent `POST /api/v1/auth/login` submits the old default or env password (`src/server/services/iam/iamAuthOps.ts:162`). | Hash verification fails (`!isValid`); Case 3 evaluates `isEnvCredentialAlreadyConsumed` (`iamAuthOps.ts:54`). |
| 3 | History and/or `system_configuration` fingerprint match confirms credential is already consumed (`alreadySuperseded === true`). | **Handled Safely** — Case 3 overwrite is blocked, `401` is returned, and the user's personal password remains intact across restarts (`PW-LIFECYCLE-4`). |
