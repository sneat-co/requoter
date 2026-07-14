import {
  IOnboardCar,
  IOnboardDriver,
  IOnboardInsurance,
  IOnboardRequest,
} from '@sneat/extension-requoter-contract';
import { normalizeCar } from '../../blocks/car/car-form';

/**
 * The onboarding form's working draft — the three sections that the MVP onboard
 * endpoint (`POST /v0/requoter/onboard`) actually consumes: Car, Drivers and the
 * current-insurance ("Cover") details. The Address section is collected on the
 * page for completeness of the profile draft but is NOT part of this request —
 * the endpoint's success criteria are car + drivers/family + insurance happening
 * + profile (see onboarding-wizard-flow#ac:single-submit-creates-profile), and
 * the backend `OnboardRequest` has no address field. Persisting the address is a
 * follow-up owned by profile-autofill-review.
 */
export interface IOnboardingDraft {
  readonly car: IOnboardCar;
  readonly drivers: readonly IOnboardDriver[];
  readonly insurance: IOnboardInsurance;
}

function cleanDriver(driver: IOnboardDriver): IOnboardDriver {
  return {
    firstName: driver.firstName?.trim() ?? '',
    lastName: driver.lastName?.trim() ?? '',
    ...(driver.isPrimary ? { isPrimary: true } : {}),
  };
}

function cleanInsurance(insurance: IOnboardInsurance): IOnboardInsurance {
  const clean = (s?: string): string | undefined => {
    const t = s?.trim();
    return t ? t : undefined;
  };
  return {
    insurer: clean(insurance.insurer),
    policyNumber: clean(insurance.policyNumber),
    renewalDate: clean(insurance.renewalDate),
  };
}

/**
 * Assemble the single onboarding request POSTed to the requoter onboard endpoint.
 *
 * - the car is normalized (trimmed, empty optionals dropped, name derived from
 *   make+model when blank) so it always carries a non-empty name;
 * - drivers with neither a first nor last name are dropped (the backend rejects a
 *   nameless driver), remaining names are trimmed, and if the user marked no
 *   primary, the first surviving driver is made primary so exactly one primary
 *   is sent;
 * - insurance fields are trimmed with empties dropped.
 *
 * Pure so it is unit-tested and reused by the form's submit path.
 */
export function buildOnboardRequest(
  spaceID: string,
  draft: IOnboardingDraft,
): IOnboardRequest {
  const drivers = draft.drivers
    .map(cleanDriver)
    .filter((d) => d.firstName !== '' || d.lastName !== '');

  if (drivers.length > 0 && !drivers.some((d) => d.isPrimary)) {
    drivers[0] = { ...drivers[0], isPrimary: true };
  }

  return {
    spaceID,
    car: normalizeCar(draft.car),
    drivers,
    insurance: cleanInsurance(draft.insurance),
  };
}
