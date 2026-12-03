import { Hono } from 'hono';
import { registerOnboardingInviteRoutes } from './onboardingInviteRoutes';
import { registerOnboardingStatusRoutes } from './onboardingStatusRoutes';
import { registerOnboardingDraftRoutes } from './onboardingDraftRoutes';
import { registerOnboardingSetupRoutes } from './onboardingSetupRoutes';

export function createOnboardingRouter() {
  const router = new Hono();

  registerOnboardingInviteRoutes(router);
  registerOnboardingStatusRoutes(router);
  registerOnboardingDraftRoutes(router);
  registerOnboardingSetupRoutes(router);

  return router;
}
