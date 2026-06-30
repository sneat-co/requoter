import { IDriver } from '@sneat/extension-requoter-contract';
import { addDriver, removeDriver } from './drivers-list';

const mk = (id: string, isPrimary = false): IDriver => ({
  id,
  firstName: 'A',
  lastName: 'B',
  dateOfBirth: '1990-01-01',
  licence: { type: 'full', number: 'X', yearsHeld: 3, countryOfIssue: 'IE' },
  occupation: { title: 'Engineer', employmentStatus: 'employed' },
  ncbYears: 1,
  isPrimary,
});

describe('addDriver / removeDriver', () => {
  it('adds then removes a driver (verifies driver-block#ac:add-and-remove-drivers)', () => {
    const a = mk('d1', true);
    const b = mk('d2');
    const withB = addDriver([a], b);
    expect(withB.map((d) => d.id)).toEqual(['d1', 'd2']);

    const removed = removeDriver(withB, 'd2');
    expect(removed.map((d) => d.id)).toEqual(['d1']);
  });
});
