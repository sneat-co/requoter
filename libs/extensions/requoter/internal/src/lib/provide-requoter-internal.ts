import { Provider } from '@angular/core';
import {
  REQUOTER_ONBOARD_SERVICE,
  REQUOTER_SERVICE,
} from '@sneat/extension-requoter-contract';
import { ListService, RequoterOnboardService } from './services';

// The single registration point for this extension's implementation lib: it binds
// EVERY contract token to its concrete implementation so a consuming host wires all
// of requoter's capabilities in one call. Consumers depend only on the contract
// interfaces/tokens and never import this factory or the impl classes directly.
//
// Feature-scoped, lazily-loaded capabilities that pull in heavy cross-module
// services (e.g. the profile read view, which needs Assetus's AssetService) are
// NOT bound here — they ship as route-scoped provider bundles (see
// `provideRequoterProfile()` / `requoterProfileRoutes`) so those services are
// instantiated only when their route is actually opened, never at app root.
export function provideRequoterInternal(): Provider[] {
  return [
    ListService,
    { provide: REQUOTER_SERVICE, useExisting: ListService },
    RequoterOnboardService,
    { provide: REQUOTER_ONBOARD_SERVICE, useExisting: RequoterOnboardService },
  ];
}
