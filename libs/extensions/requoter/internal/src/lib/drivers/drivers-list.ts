// Pure drivers-list mutation logic for the driver-block feature.
// Operates on the profile-data-model IDriver type; no Angular, no I/O.

import { IDriver } from '@sneat/extension-requoter-contract';

/** Thrown when a removal would empty the drivers list (a profile needs >=1 driver). */
export class CannotRemoveOnlyDriverError extends Error {
  constructor() {
    super('Cannot remove the only driver');
    this.name = 'CannotRemoveOnlyDriverError';
  }
}

/** Append a driver to the list. */
export function addDriver(drivers: readonly IDriver[], driver: IDriver): IDriver[] {
  return [...drivers, driver];
}

/**
 * Remove the driver with the given id.
 * Throws CannotRemoveOnlyDriverError if that driver is the only one in the list.
 */
export function removeDriver(
  drivers: readonly IDriver[],
  driverId: string,
): IDriver[] {
  const exists = drivers.some((d) => d.id === driverId);
  if (exists && drivers.length <= 1) {
    throw new CannotRemoveOnlyDriverError();
  }
  return drivers.filter((d) => d.id !== driverId);
}

/** Make `driverId` the sole primary driver, clearing every other driver's flag. */
export function switchPrimary(
  drivers: readonly IDriver[],
  driverId: string,
): IDriver[] {
  return drivers.map((d) => ({ ...d, isPrimary: d.id === driverId }));
}
