import { Provider } from '@angular/core';
import { Route } from '@angular/router';
import { AssetService } from '@sneat/ext-assetus-components';
import { REQUOTER_PROFILE_SERVICE } from '@sneat/extension-requoter-contract';
import { RequoterProfileService } from './services';

/**
 * Route-scoped providers for the profile read view. Attaching these to a route's
 * `providers` (not app root) means `AssetService` + the profile read service are
 * instantiated lazily — only when a profile route is actually opened — and torn
 * down with that route subtree. `AssetService` is not `providedIn:'root'`, so it
 * is provided here; the profile service re-reads the referenced car + insurance
 * document through it. The shared details page injects only
 * `REQUOTER_PROFILE_SERVICE`.
 */
export function provideRequoterProfile(): Provider[] {
  return [
    AssetService,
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
      import('@sneat/extension-requoter-shared').then(
        (m) => m.ProfileDetailsPageComponent,
      ),
  },
];
