// Pure drivers-list mutation logic for the driver-block feature.
// Operates on the profile-data-model IDriver type; no Angular, no I/O.

import { IDriver, IProposer } from '@sneat/extension-requoter-contract';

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

/**
 * Remove a driver; if it was the primary, promote a remaining driver so exactly
 * one primary always remains. Honours the one-driver floor via removeDriver.
 */
export function removeDriverWithReassignment(
  drivers: readonly IDriver[],
  driverId: string,
): IDriver[] {
  const removed = drivers.find((d) => d.id === driverId);
  const remaining = removeDriver(drivers, driverId);
  if (removed?.isPrimary && remaining.length > 0 && !remaining.some((d) => d.isPrimary)) {
    const promoteId = remaining[0].id;
    if (promoteId) {
      return switchPrimary(remaining, promoteId);
    }
  }
  return remaining;
}

/**
 * Validate the Drivers step invariants: exactly one primary driver; a driving
 * proposer's driverId resolves to a driver in the list; a non-driving proposer
 * (no driverId) retains contact details. Throws on violation.
 */
export function validateDriversStep(step: {
  proposer: IProposer;
  drivers: readonly IDriver[];
}): void {
  const primaries = step.drivers.filter((d) => d.isPrimary).length;
  if (primaries !== 1) {
    throw new Error(
      `drivers step: expected exactly one primary driver, found ${primaries}`,
    );
  }
  if (step.proposer.driverId) {
    if (!step.drivers.some((d) => d.id === step.proposer.driverId)) {
      throw new Error(
        `drivers step: proposer.driverId references a driver not in the list`,
      );
    }
  } else if (!step.proposer.email || !step.proposer.phone) {
    throw new Error(
      `drivers step: non-driving proposer must retain email and phone`,
    );
  }
}
