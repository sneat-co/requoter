import { IVehicleRef } from '@sneat/extension-requoter-contract';

/**
 * A car that is only *being considered* (prospective) must not drive real-world
 * reminders or budgeting, and must not be fed to Surpriseless as a confirmed
 * commitment — only an owned car is a real obligation. Verifies
 * assetus-car-integration#ac:prospective-no-reminders-until-converted.
 */
export function isReminderEligible(vehicle: IVehicleRef): boolean {
  return vehicle.ownership === 'owned';
}

/** A prospective car must not be surfaced to Surpriseless (it is not yet a
 * commitment); an owned car may be. */
export function isCommitmentForSurpriseless(vehicle: IVehicleRef): boolean {
  return vehicle.ownership === 'owned';
}

/**
 * Convert a prospective car to owned (the user acquired it) — flips ownership so
 * the same car becomes reminder-eligible. Pure: returns a new ref, leaving the
 * input untouched. The Assetus "purchased" lifecycle write is applied separately
 * by the vehicle service; this is the profile-side ownership transition.
 */
export function convertToOwned(vehicle: IVehicleRef): IVehicleRef {
  return { ...vehicle, ownership: 'owned' };
}
