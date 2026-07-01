import { IOnboardRequest, IOnboardResponse } from '@sneat/extension-requoter-contract';
import { buildProfileViewFromOnboard } from './build-profile-view';

const request: IOnboardRequest = {
  spaceID: 's1',
  car: {
    name: 'Family car',
    make: 'Toyota',
    model: 'Corolla',
    reg: 'AB12 CDE',
    year: 2019,
    annualMileage: 8000,
    classOfUse: 'social',
  },
  drivers: [
    { firstName: 'Sam', lastName: 'Smith', isPrimary: true },
    { firstName: 'Pat', lastName: 'Jones' },
  ],
  insurance: { insurer: 'Aviva', policyNumber: 'POL-1', renewalDate: '2027-01-15' },
};

const response: IOnboardResponse = {
  assetID: 'asset1',
  contactIDs: ['c1', 'c2'],
  insuranceDocID: 'doc1',
  happeningID: 'h1',
  profileID: 'p1',
};

describe('buildProfileViewFromOnboard', () => {
  it('carries the profileID and vehicle name', () => {
    const v = buildProfileViewFromOnboard(request, response);
    expect(v.profileID).toBe('p1');
    expect(v.vehicleName).toBe('Family car');
  });

  it('builds the vehicle ref from entered car + returned assetID (owned)', () => {
    const v = buildProfileViewFromOnboard(request, response);
    expect(v.vehicle).toEqual({
      assetId: 'asset1',
      ownership: 'owned',
      displayCache: { make: 'Toyota', model: 'Corolla', reg: 'AB12 CDE', year: 2019 },
    });
  });

  it('marks a prospective car as prospective', () => {
    const v = buildProfileViewFromOnboard(
      { ...request, car: { ...request.car, prospective: true } },
      response,
    );
    expect(v.vehicle?.ownership).toBe('prospective');
  });

  it('pairs each entered driver with the returned contactID, preserving order', () => {
    const v = buildProfileViewFromOnboard(request, response);
    expect(v.drivers).toEqual([
      { contactID: 'c1', name: 'Sam Smith' },
      { contactID: 'c2', name: 'Pat Jones' },
    ]);
  });

  it('maps the insurance block and orphan cover/usage fields', () => {
    const v = buildProfileViewFromOnboard(request, response);
    expect(v.insurance).toEqual({
      docID: 'doc1',
      insurer: 'Aviva',
      policyNumber: 'POL-1',
      renewalDate: '2027-01-15',
    });
    expect(v.coverStartDate).toBe('2027-01-15');
    expect(v.annualMileage).toBe(8000);
    expect(v.classOfUse).toBe('social');
  });

  it('omits the vehicle when no assetID was returned', () => {
    const v = buildProfileViewFromOnboard(request, { profileID: 'p1' });
    expect(v.vehicle).toBeUndefined();
  });

  it('omits insurance when nothing was entered or created', () => {
    const v = buildProfileViewFromOnboard(
      { ...request, insurance: {} },
      { profileID: 'p1', assetID: 'a1', contactIDs: ['c1', 'c2'] },
    );
    expect(v.insurance).toBeUndefined();
  });
});
