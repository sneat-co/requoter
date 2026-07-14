import { IOnboardCar, IVehicleRef } from '@sneat/extension-requoter-contract';

/**
 * Build the onboard request's car section from a vehicle the Car step already
 * created/selected in Assetus. Because the asset exists, the resulting
 * `IOnboardCar` carries its `assetID` — the onboard endpoint references that
 * asset instead of creating a new car, and the detail fields (make/model/reg/
 * year) are advisory context copied from the ref's display cache. Ownership maps
 * to the `prospective` flag; usage fields (annualMileage, classOfUse) pass
 * through for the profile draft.
 *
 * Pure so it is unit-tested and reused by the onboarding form's submit path.
 */
export function carFromVehicleRef(ref: IVehicleRef): IOnboardCar {
  const dc = ref.displayCache;
  const make = dc.make?.trim() || undefined;
  const model = dc.model?.trim() || undefined;
  const reg = dc.reg?.trim() || undefined;
  const year = dc.year && dc.year > 0 ? dc.year : undefined;
  const name = [make, model].filter(Boolean).join(' ') || reg || 'Your car';
  return {
    name,
    assetID: ref.assetId,
    ...(make ? { make } : {}),
    ...(model ? { model } : {}),
    ...(reg ? { reg } : {}),
    ...(year ? { year } : {}),
    ...(ref.ownership === 'prospective' ? { prospective: true } : {}),
    ...(ref.annualMileage != null ? { annualMileage: ref.annualMileage } : {}),
    ...(ref.classOfUse ? { classOfUse: ref.classOfUse } : {}),
  };
}
