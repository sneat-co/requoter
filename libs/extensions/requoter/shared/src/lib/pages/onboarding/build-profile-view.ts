import {
  IOnboardRequest,
  IOnboardResponse,
  IProfileView,
  IProfileViewDriver,
  IProfileViewInsurance,
  IVehicleRef,
} from '@sneat/extension-requoter-contract';

/** Router navigation state carried from onboarding to the details page, so the
 * just-created profile renders without a Firestore read. */
export interface IOnboardingNavState {
  readonly profileView: IProfileView;
}

/**
 * Build an {@link IProfileView} from what the user just entered + the ids the
 * onboard endpoint returned. Used as navigation state on the success redirect so
 * the details page renders the freshly-created profile immediately, with no read
 * round-trip. On a later cold load the page instead composes the view from
 * Firestore via `REQUOTER_PROFILE_SERVICE`.
 *
 * Pure so it is unit-tested independently of the page.
 */
export function buildProfileViewFromOnboard(
  request: IOnboardRequest,
  response: IOnboardResponse,
): IProfileView {
  const car = request.car;
  const vehicle: IVehicleRef | undefined = response.assetID
    ? {
        assetId: response.assetID,
        ownership: car.prospective ? 'prospective' : 'owned',
        displayCache: {
          make: car.make ?? '',
          model: car.model ?? '',
          reg: car.reg ?? '',
          year: car.year ?? 0,
        },
      }
    : undefined;

  const drivers: IProfileViewDriver[] = request.drivers.map((d, i) => {
    const contactID = response.contactIDs?.[i] ?? '';
    const name = [d.firstName, d.lastName].filter(Boolean).join(' ') || contactID;
    return { contactID, name };
  });

  const ins = request.insurance;
  const insurance: IProfileViewInsurance | undefined =
    ins.insurer || ins.policyNumber || ins.renewalDate || response.insuranceDocID
      ? {
          docID: response.insuranceDocID,
          insurer: ins.insurer,
          policyNumber: ins.policyNumber,
          renewalDate: ins.renewalDate,
        }
      : undefined;

  return {
    profileID: response.profileID ?? '',
    vehicle,
    vehicleName: car.name || undefined,
    drivers,
    insurance,
    coverStartDate: ins.renewalDate,
    annualMileage: car.annualMileage,
    classOfUse: car.classOfUse,
  };
}
