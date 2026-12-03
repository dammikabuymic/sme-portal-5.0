import { getNeonSql, setNeonSql, isUseNeon, setUseNeon } from '../../src/server/kernel';
import { runPreflightSuite } from './migration/preflightSuite';
import { runTransferAndCutoverSuite } from './migration/transferAndCutoverSuite';

export { createDisposablePostgresHarness } from './migration/disposablePostgresHarness';
export { runPreflightSuite } from './migration/preflightSuite';
export { runTransferAndCutoverSuite } from './migration/transferAndCutoverSuite';

export async function runMigrationAcceptanceSuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  const prevSql = getNeonSql();
  const prevUseNeon = isUseNeon();

  try {
    await runPreflightSuite(test);
    await runTransferAndCutoverSuite(test);
  } finally {
    setNeonSql(prevSql);
    setUseNeon(prevUseNeon);
  }
}
