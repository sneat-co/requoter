import { IOnboardingDraft, buildOnboardRequest } from './build-onboard-request';

function draft(overrides: Partial<IOnboardingDraft> = {}): IOnboardingDraft {
  return {
    car: { name: 'Family car' },
    drivers: [{ firstName: 'Sam', lastName: 'Smith', isPrimary: true }],
    insurance: {},
    ...overrides,
  };
}

describe('buildOnboardRequest', () => {
  it('carries the spaceID through', () => {
    expect(buildOnboardRequest('space1', draft()).spaceID).toBe('space1');
  });

  it('normalizes the car (derives name from make+model when blank)', () => {
    const req = buildOnboardRequest('s', draft({ car: { name: '', make: 'Toyota', model: 'Corolla' } }));
    expect(req.car.name).toBe('Toyota Corolla');
  });

  it('preserves the car assetID so the backend references it', () => {
    const req = buildOnboardRequest('s', draft({
      car: { name: 'Toyota Corolla', assetID: 'asset123', make: 'Toyota', model: 'Corolla' },
    }));
    expect(req.car.assetID).toBe('asset123');
  });

  it('drops drivers that have neither a first nor a last name', () => {
    const req = buildOnboardRequest('s', draft({
      drivers: [
        { firstName: 'Sam', lastName: '', isPrimary: true },
        { firstName: '  ', lastName: '   ' },
      ],
    }));
    expect(req.drivers).toHaveLength(1);
    expect(req.drivers[0].firstName).toBe('Sam');
  });

  it('trims driver names', () => {
    const req = buildOnboardRequest('s', draft({
      drivers: [{ firstName: '  Sam ', lastName: ' Smith ', isPrimary: true }],
    }));
    expect(req.drivers[0].firstName).toBe('Sam');
    expect(req.drivers[0].lastName).toBe('Smith');
  });

  it('makes the first surviving driver primary when the user marked none', () => {
    const req = buildOnboardRequest('s', draft({
      drivers: [
        { firstName: 'Sam', lastName: 'Smith' },
        { firstName: 'Pat', lastName: 'Jones' },
      ],
    }));
    expect(req.drivers[0].isPrimary).toBe(true);
    expect(req.drivers[1].isPrimary).toBeUndefined();
  });

  it('keeps the user-chosen primary and does not add another', () => {
    const req = buildOnboardRequest('s', draft({
      drivers: [
        { firstName: 'Sam', lastName: 'Smith' },
        { firstName: 'Pat', lastName: 'Jones', isPrimary: true },
      ],
    }));
    expect(req.drivers[0].isPrimary).toBeUndefined();
    expect(req.drivers[1].isPrimary).toBe(true);
  });

  it('trims insurance fields and drops empties', () => {
    const req = buildOnboardRequest('s', draft({
      insurance: { insurer: '  Aviva ', policyNumber: '   ', renewalDate: '2027-01-15' },
    }));
    expect(req.insurance.insurer).toBe('Aviva');
    expect(req.insurance.policyNumber).toBeUndefined();
    expect(req.insurance.renewalDate).toBe('2027-01-15');
  });

  it('tolerates an empty drivers list (no primary forced)', () => {
    const req = buildOnboardRequest('s', draft({ drivers: [] }));
    expect(req.drivers).toEqual([]);
  });
});
