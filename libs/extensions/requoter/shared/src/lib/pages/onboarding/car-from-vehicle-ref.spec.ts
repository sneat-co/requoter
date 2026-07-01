import { describe, expect, it } from 'vitest';
import { IVehicleRef } from '@sneat/extension-requoter-contract';
import { carFromVehicleRef } from './car-from-vehicle-ref';

const ownedRef: IVehicleRef = {
  assetId: 'asset123',
  ownership: 'owned',
  displayCache: { make: 'Toyota', model: 'Corolla', reg: 'AB12CDE', year: 2019 },
};

describe('carFromVehicleRef', () => {
  it('references the Assetus assetId via assetID', () => {
    expect(carFromVehicleRef(ownedRef).assetID).toBe('asset123');
  });

  it('carries make/model/reg/year from the display cache', () => {
    const car = carFromVehicleRef(ownedRef);
    expect(car.make).toBe('Toyota');
    expect(car.model).toBe('Corolla');
    expect(car.reg).toBe('AB12CDE');
    expect(car.year).toBe(2019);
  });

  it('derives the name from make + model', () => {
    expect(carFromVehicleRef(ownedRef).name).toBe('Toyota Corolla');
  });

  it('does not mark an owned car prospective', () => {
    expect(carFromVehicleRef(ownedRef).prospective).toBeUndefined();
  });

  it('marks a prospective car prospective', () => {
    const car = carFromVehicleRef({ ...ownedRef, ownership: 'prospective' });
    expect(car.prospective).toBe(true);
  });

  it('omits a zero/blank year and empty detail fields', () => {
    const sparse: IVehicleRef = {
      assetId: 'a1',
      ownership: 'owned',
      displayCache: { make: '', model: '', reg: 'XYZ 1', year: 0 },
    };
    const car = carFromVehicleRef(sparse);
    expect(car.year).toBeUndefined();
    expect(car.make).toBeUndefined();
    expect(car.model).toBeUndefined();
    expect(car.reg).toBe('XYZ 1');
  });

  it('falls back to reg, then to a default, for the name', () => {
    const regOnly: IVehicleRef = {
      assetId: 'a1',
      ownership: 'owned',
      displayCache: { make: '', model: '', reg: 'XYZ 1', year: 0 },
    };
    expect(carFromVehicleRef(regOnly).name).toBe('XYZ 1');

    const bare: IVehicleRef = {
      assetId: 'a1',
      ownership: 'owned',
      displayCache: { make: '', model: '', reg: '', year: 0 },
    };
    expect(carFromVehicleRef(bare).name).toBe('Your car');
  });

  it('passes through usage fields when present', () => {
    const car = carFromVehicleRef({
      ...ownedRef,
      annualMileage: 8000,
      classOfUse: 'social-commuting',
    });
    expect(car.annualMileage).toBe(8000);
    expect(car.classOfUse).toBe('social-commuting');
  });
});
