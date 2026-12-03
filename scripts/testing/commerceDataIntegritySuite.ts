import { runPricingAndReservationSuite } from "./commerce/pricingAndReservationSuite";
import { runOrderLifecycleAndSecuritySuite } from "./commerce/orderLifecycleAndSecuritySuite";
import { runMigrationsAndConcurrencySuite } from "./commerce/migrationsAndConcurrencySuite";

export async function runCommerceDataIntegritySuite(
  test: (name: string, fn: () => Promise<void> | void) => Promise<void>
) {
  await runPricingAndReservationSuite(test);
  await runOrderLifecycleAndSecuritySuite(test);
  await runMigrationsAndConcurrencySuite(test);
}
