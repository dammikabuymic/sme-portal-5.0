import { runEdgeAndProviderSecurity } from "./security/edgeAndProviderSecurity";
import { runIamAndSessionSecurity } from "./security/iamAndSessionSecurity";
import { runSanitizationAndFailClosedSecurity } from "./security/sanitizationAndFailClosedSecurity";
import { runCrossRoleAndReservationSuite } from "./security/crossRoleAndReservationSuite";

export async function runSecuritySuite(test: (name: string, fn: () => Promise<void> | void) => Promise<void>) {
  await runEdgeAndProviderSecurity(test);
  await runIamAndSessionSecurity(test);
  await runSanitizationAndFailClosedSecurity(test);
  await runCrossRoleAndReservationSuite(test);
}
