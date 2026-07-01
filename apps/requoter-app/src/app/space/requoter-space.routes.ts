import { Route } from '@angular/router';
import {
  templateRoutes,
  RequoterSpaceMenuComponent,
} from '@sneat/extension-requoter-shared';
import {
  requoterOnboardingRoutes,
  requoterProfileRoutes,
} from '@sneat/extension-requoter-internal';
import { SpaceComponentBaseParams } from '@sneat/space-components';

// Thin, requoter-only space shell. It provides SpaceComponentBaseParams (which
// resolves the active space from the :spaceType/:spaceID route params) to all
// children, then mounts ONLY the template routes — unlike sneat-app's
// @sneat/space-pages, which bundles every extension. This keeps template.app
// decoupled while reusing the published @sneat/space-components context wiring.
export const templateSpaceRoutes: Route[] = [
  {
    path: '',
    providers: [SpaceComponentBaseParams],
    children: [
      {
        // requoter-specific side menu (space selector + the space's lists) instead
        // of the generic SpaceMenuComponent, which hardcodes every sneat-app
        // extension (Assets, Budget, Contacts, …) — none of which exist here.
        path: '',
        component: RequoterSpaceMenuComponent,
        outlet: 'menu',
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'lists',
      },
      ...templateRoutes,
      // Single-form onboarding route with its own lazy, route-scoped vehicle-
      // service providers (Assetus AssetService) for the Car step — not app root.
      ...requoterOnboardingRoutes,
      // Profile-details route with its own lazy, route-scoped providers (Assetus
      // AssetService + the profile read service) — not app root. Mounted here as a
      // sibling under the space shell so the onboard success redirect to
      // `profile/:profileID` resolves.
      ...requoterProfileRoutes,
    ],
  },
];
