export interface TestStats {
  passed: number;
  failed: number;
}

export async function runTestCase(
  name: string,
  fn: () => Promise<void> | void,
  stats: TestStats
): Promise<void> {
  try {
    await fn();
    console.log(`  [PASSED] ${name}`);
    stats.passed++;
  } catch (err: any) {
    console.error(` ❌ [FAILED] ${name}:`, err.message);
    stats.failed++;
  }
}

export function printTestHeader(title: string): void {
  console.log('\n============================================================');
  console.log(` ${title}`);
  console.log('============================================================\n');
}

export function printTestSummary(stats: TestStats): void {
  console.log('\n============================================================');
  console.log(` TEST SUMMARY: ${stats.passed} PASSED | ${stats.failed} FAILED`);
  console.log('============================================================\n');
}
