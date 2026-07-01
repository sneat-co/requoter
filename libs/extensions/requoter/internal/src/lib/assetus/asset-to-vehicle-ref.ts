import {
  IAssetVehicleContext,
  IAssetVehicleExtra,
} from '@sneat/mod-assetus-core';
import {
  IVehicleRef,
  VehicleOwnership,
} from '@sneat/extension-requoter-contract';

/**
 * Map an Assetus vehicle asset to the profile's `IVehicleRef`: the `assetId`,
 * an `ownership` marker, and a small `displayCache` (make/model/reg/year) ONLY —
 * never a forked copy of the asset. The live asset is always re-read from Assetus
 * when used; this cache exists just so a profile list/detail can render without a
 * round-trip. Verifies assetus-car-integration#ac:profile-keeps-reference-not-copy.
 *
 * Ownership heuristic (read-side): a car the space actually holds
 * (`owning`/`renting`/`leasing`) maps to `owned`; only an `undisclosed` possession
 * maps to `prospective`. The write side (creating a "car under consideration")
 * sets possession authoritatively — see assetus-car-integration REQ:owned-or-prospective.
 */
export function assetToVehicleRef(asset: IAssetVehicleContext): IVehicleRef {
  const record = asset.dbo ?? asset.brief;
  const extra = (asset.dbo?.extra ?? asset.brief?.extra) as
    | IAssetVehicleExtra
    | undefined;
  const ownership: VehicleOwnership =
    record?.possession && record.possession !== 'undisclosed'
      ? 'owned'
      : 'prospective';
  return {
    assetId: asset.id,
    ownership,
    displayCache: {
      make: extra?.make ?? '',
      model: extra?.model ?? '',
      reg: extra?.regNumber ?? '',
      year: record?.yearOfBuild ?? 0,
    },
  };
}
