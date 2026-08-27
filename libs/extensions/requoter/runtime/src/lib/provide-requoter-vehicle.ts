import { Provider } from '@angular/core';
import { Route } from '@angular/router';
import { REQUOTER_VEHICLE_SERVICE } from '@sneat/extension-requoter-contract';
import { AssetusVehicleService } from './services';

/**
 * Route-scoped providers for the Car step's create/select-via-Assetus service.
 * Like the profile view, it uses the Assetus contract supplied by the host, so
 * the Requoter implementation remains independent of Assetus internals.
 */
export function provideRequoterVehicle(): Provider[] {
  return [
    AssetusVehicleService,
    { provide: REQUOTER_VEHICLE_SERVICE, useExisting: AssetusVehicleService },
  ];
}

/**
 * The single-form onboarding route with its lazy vehicle-service providers baked
 * in. The onboarding page's Car step creates/selects a real Assetus vehicle, so
 * the route carries `provideRequoterVehicle()` route-scoped (Assetus
 * provider is only instantiated when onboarding opens. Both hosts mount it under
 * the space shell with
 * `...requoterOnboardingRoutes` (replacing the old provider-less export that
 * lived in `-shared`); `internal` may import `shared`, so the page is lazy-loaded
 * from the shared lib while the providers stay route-scoped. The onboard success
 * exit — `profile/:profileID` — is a sibling in `requoterProfileRoutes`.
 *
 * `REQUOTER_ONBOARD_SERVICE` is bound at app root by `provideRequoter()`
 * (both hosts), so it is not repeated here.
 */
export const requoterOnboardingRoutes: Route[] = [
  {
    path: 'onboarding',
    data: { title: 'Get a quote' },
    providers: [...provideRequoterVehicle()],
    loadComponent: () =>
      import('@sneat/extension-requoter-ui').then(
        (m) => m.OnboardingFormPageComponent,
      ),
  },
];
