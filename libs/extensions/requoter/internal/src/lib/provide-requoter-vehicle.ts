import { Provider } from '@angular/core';
import { Route } from '@angular/router';
import { AssetService } from '@sneat/ext-assetus-components';
import { REQUOTER_VEHICLE_SERVICE } from '@sneat/extension-requoter-contract';
import { AssetusVehicleService } from './services';

/**
 * Route-scoped providers for the Car step's create/select-via-Assetus service.
 * Like the profile view, this pulls in Assetus's `AssetService` (not
 * `providedIn:'root'`), so it is provided on the route that hosts the Car step —
 * instantiated only when that route opens, never at app root.
 */
export function provideRequoterVehicle(): Provider[] {
  return [
    AssetService,
    AssetusVehicleService,
    { provide: REQUOTER_VEHICLE_SERVICE, useExisting: AssetusVehicleService },
  ];
}

/**
 * The single-form onboarding route with its lazy vehicle-service providers baked
 * in. The onboarding page's Car step creates/selects a real Assetus vehicle, so
 * the route carries `provideRequoterVehicle()` route-scoped (Assetus
 * `AssetService` is NOT `providedIn:'root'`) — instantiated only when onboarding
 * opens, never at app root. Both hosts mount it under the space shell with
 * `...requoterOnboardingRoutes` (replacing the old provider-less export that
 * lived in `-shared`); `internal` may import `shared`, so the page is lazy-loaded
 * from the shared lib while the providers stay route-scoped. The onboard success
 * exit — `profile/:profileID` — is a sibling in `requoterProfileRoutes`.
 *
 * `REQUOTER_ONBOARD_SERVICE` is bound at app root by `provideRequoterInternal()`
 * (both hosts), so it is not repeated here.
 */
export const requoterOnboardingRoutes: Route[] = [
  {
    path: 'onboarding',
    data: { title: 'Get a quote' },
    providers: [...provideRequoterVehicle()],
    loadComponent: () =>
      import('@sneat/extension-requoter-shared').then(
        (m) => m.OnboardingFormPageComponent,
      ),
  },
];
