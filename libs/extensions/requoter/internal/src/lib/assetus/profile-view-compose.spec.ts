import { IIdAndBrief } from '@sneat/core';
import { IContactBrief } from '@sneat/extension-contactus-contract';
import {
  composeProfileView,
  contactDisplayName,
  documentAssetToInsurance,
  DocumentAsset,
  mapProfileDrivers,
} from './profile-view-compose';

function contact(id: string, firstName?: string, lastName?: string): IIdAndBrief<IContactBrief> {
  return {
    id,
    brief: { type: 'person', names: { firstName, lastName } } as IContactBrief,
  };
}

describe('contactDisplayName', () => {
  it('joins first + last name', () => {
    expect(contactDisplayName(contact('c1', 'Sam', 'Smith'))).toBe('Sam Smith');
  });
  it('falls back to the id when unnamed', () => {
    expect(contactDisplayName(contact('c1'))).toBe('c1');
  });
});

describe('mapProfileDrivers', () => {
  it('resolves referenced ids to names, preserving order', () => {
    const contacts = [contact('c1', 'Sam', 'Smith'), contact('c2', 'Pat', 'Jones')];
    const drivers = mapProfileDrivers(contacts, ['c2', 'c1']);
    expect(drivers).toEqual([
      { contactID: 'c2', name: 'Pat Jones' },
      { contactID: 'c1', name: 'Sam Smith' },
    ]);
  });
  it('shows the id when a contact is not (yet) available', () => {
    const drivers = mapProfileDrivers([], ['c9']);
    expect(drivers).toEqual([{ contactID: 'c9', name: 'c9' }]);
  });
});

describe('documentAssetToInsurance', () => {
  it('projects the document extra onto the insurance block', () => {
    const asset = {
      id: 'doc1',
      dbo: { extra: { issuedBy: 'Aviva', number: 'POL-1', expiresOn: '2027-01-15' } },
    } as unknown as DocumentAsset;
    expect(documentAssetToInsurance(asset)).toEqual({
      docID: 'doc1',
      insurer: 'Aviva',
      policyNumber: 'POL-1',
      renewalDate: '2027-01-15',
    });
  });
  it('falls back to the profile cover date when the document is missing', () => {
    expect(documentAssetToInsurance(undefined, '2027-03-01')).toEqual({
      renewalDate: '2027-03-01',
    });
  });
  it('is undefined when there is neither a document nor a fallback', () => {
    expect(documentAssetToInsurance(undefined)).toBeUndefined();
  });
});

describe('composeProfileView', () => {
  it('carries the orphan cover/usage fields from the stored dbo', () => {
    const view = composeProfileView(
      'p1',
      { coverStartDate: '2026-07-01', annualMileage: 8000, classOfUse: 'social' },
      undefined,
      undefined,
      undefined,
      [],
    );
    expect(view).toEqual({
      profileID: 'p1',
      vehicle: undefined,
      vehicleName: undefined,
      drivers: [],
      insurance: undefined,
      coverStartDate: '2026-07-01',
      annualMileage: 8000,
      classOfUse: 'social',
    });
  });
});
