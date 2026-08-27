import { Provider } from '@angular/core';
import { Route } from '@angular/router';
import { REQUOTER_PROFILE_SERVICE } from '@sneat/extension-requoter-contract';
import { RequoterProfileService } from './services';

/**
 * Route-scoped providers for the profile read view. Attaching these to a route's
 * `providers` (not app root) means the profile read service is instantiated
 * lazily — only when a profile route is actually opened — and torn down with
 * that route subtree. The host supplies the Assetus implementation through the
 * contract token; the shared details page injects only
 * `REQUOTER_PROFILE_SERVICE`.
 */
export function provideRequoterProfile(): Provider[] {
  return [
    RequoterProfileService,
    { provide: REQUOTER_PROFILE_SERVICE, useExisting: RequoterProfileService },
  ];
}

/**
 * The profile-details route with its lazy providers baked in. A host mounts it
 * under the space shell (`space/:spaceType/:spaceID/...`) with
 * `...requoterProfileRoutes`; the same export serves both `requoter-app` and
 * `sneat-apps`. `internal` may import `shared`, so the page is lazy-loaded from
 * the shared lib here while the providers stay route-scoped.
 */
export const requoterProfileRoutes: Route[] = [
  {
    path: 'profile/:profileID',
    data: { title: 'Your quote profile' },
    providers: [...provideRequoterProfile()],
    loadComponent: () =>
      import('@sneat/extension-requoter-ui').then(
        (m) => m.ProfileDetailsPageComponent,
      ),
  },
];
