import { Route } from '@angular/router';

/**
 * Host-agnostic onboarding routes, mounted under a space shell that provides the
 * Sneat platform's Space context, auth and navigation (`SpaceComponentBaseParams`).
 * The standalone `requoter-app` gets these via `templateRoutes`; `sneat-apps`
 * mounts the identical export — the single onboarding form runs in both hosts
 * with no standalone-only dependency and no forked component
 * (onboarding-wizard-flow#ac:form-runs-in-both-hosts).
 */
export const requoterOnboardingRoutes: Route[] = [
  {
    path: 'onboarding',
    data: { title: 'Get a quote' },
    loadComponent: () =>
      import('./onboarding-form.page').then((m) => m.OnboardingFormPageComponent),
  },
  {
    // Exit target of a successful onboard (redirected to with replaceUrl).
    path: 'profile/:profileID',
    data: { title: 'Your quote profile' },
    loadComponent: () =>
      import('./profile-details.page').then((m) => m.ProfileDetailsPageComponent),
  },
];
