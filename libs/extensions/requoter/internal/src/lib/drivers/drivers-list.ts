// Pure drivers-list mutation logic for the driver-block feature.
// Operates on the profile-data-model IDriver type; no Angular, no I/O.

import { IDriver } from '@sneat/extension-requoter-contract';

/** Append a driver to the list. */
export function addDriver(drivers: readonly IDriver[], driver: IDriver): IDriver[] {
  return [...drivers, driver];
}

/** Remove the driver with the given id. */
export function removeDriver(
  drivers: readonly IDriver[],
  driverId: string,
): IDriver[] {
  return drivers.filter((d) => d.id !== driverId);
}

/** Make `driverId` the sole primary driver, clearing every other driver's flag. */
export function switchPrimary(
  drivers: readonly IDriver[],
  driverId: string,
): IDriver[] {
  return drivers.map((d) => ({ ...d, isPrimary: d.id === driverId }));
}
