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
  // The onboard success exit — `profile/:profileID` — is provided by
  // `requoterProfileRoutes` in `@sneat/extension-requoter-internal`, which carries
  // route-scoped providers (Assetus AssetService + the profile read service). The
  // host mounts both bundles under the same space shell.
];
