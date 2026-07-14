import { IAssetVehicleContext } from '@sneat/mod-assetus-core';
import { assetToVehicleRef } from './asset-to-vehicle-ref';

function vehicleAsset(
  overrides: Partial<IAssetVehicleContext['dbo']> = {},
): IAssetVehicleContext {
  return {
    id: 'asset1',
    space: { id: 'space1', type: 'family' },
    dbo: {
      title: 'My car',
      status: 'active',
      category: 'vehicle',
      type: 'car',
      possession: 'owning',
      yearOfBuild: 2019,
      extraType: 'vehicle',
      extra: {
        make: 'Toyota',
        model: 'Corolla',
        regNumber: 'AB12 CDE',
        engineType: '',
        engineFuel: 'petrol',
      },
      ...overrides,
    },
  } as IAssetVehicleContext;
}

describe('assetToVehicleRef', () => {
  it('references the assetId without copying the asset', () => {
    expect(assetToVehicleRef(vehicleAsset()).assetId).toBe('asset1');
  });

  it('builds the display cache from the vehicle extra + year', () => {
    const ref = assetToVehicleRef(vehicleAsset());
    expect(ref.displayCache).toEqual({
      make: 'Toyota',
      model: 'Corolla',
      reg: 'AB12 CDE',
      year: 2019,
    });
  });

  it('marks a possessed car as owned', () => {
    expect(assetToVehicleRef(vehicleAsset({ possession: 'owning' })).ownership).toBe(
      'owned',
    );
    expect(assetToVehicleRef(vehicleAsset({ possession: 'leasing' })).ownership).toBe(
      'owned',
    );
  });

  it('marks an undisclosed-possession car as prospective', () => {
    expect(
      assetToVehicleRef(vehicleAsset({ possession: 'undisclosed' })).ownership,
    ).toBe('prospective');
  });

  it('tolerates a missing extra (empty cache fields)', () => {
    const ref = assetToVehicleRef(vehicleAsset({ extra: undefined }));
    expect(ref.displayCache).toEqual({ make: '', model: '', reg: '', year: 2019 });
  });
});
