import { Provider } from '@angular/core';
import { AssetService } from '@sneat/ext-assetus-components';
import { REQUOTER_VEHICLE_SERVICE } from '@sneat/extension-requoter-contract';
import { AssetusVehicleService } from './services';

/**
 * Route-scoped providers for the Car step's create/select-via-Assetus service.
 * Like the profile view, this pulls in Assetus's `AssetService` (not
 * `providedIn:'root'`), so it is provided on the route that hosts the Car step —
 * instantiated only when that route opens, never at app root. Attach with the
 * onboarding route once the Car step is wired into onboarding.
 */
export function provideRequoterVehicle(): Provider[] {
  return [
    AssetService,
    AssetusVehicleService,
    { provide: REQUOTER_VEHICLE_SERVICE, useExisting: AssetusVehicleService },
  ];
}
