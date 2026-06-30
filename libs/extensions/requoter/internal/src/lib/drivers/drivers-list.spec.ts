import { IDriver, IProposer } from '@sneat/extension-requoter-contract';
import {
  addDriver,
  CannotRemoveOnlyDriverError,
  removeDriver,
  removeDriverWithReassignment,
  switchPrimary,
  validateDriversStep,
} from './drivers-list';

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

describe('switchPrimary', () => {
  it('moves the primary flag to the target and clears all others (verifies driver-block#ac:switch-primary-moves-flag)', () => {
    const drivers = [mk('d1', true), mk('d2', false), mk('d3', false)];
    const after = switchPrimary(drivers, 'd2');
    expect(after.filter((d) => d.isPrimary).map((d) => d.id)).toEqual(['d2']);
    expect(after).toHaveLength(3);
  });
});

describe('removeDriver one-driver floor', () => {
  it('blocks removing the only remaining driver (verifies driver-block#ac:cannot-remove-only-driver)', () => {
    expect(() => removeDriver([mk('d1', true)], 'd1')).toThrow(CannotRemoveOnlyDriverError);
  });

  it('still removes when more than one driver remains', () => {
    expect(removeDriver([mk('d1', true), mk('d2')], 'd2').map((d) => d.id)).toEqual(['d1']);
  });
});

describe('removeDriverWithReassignment', () => {
  it('promotes a remaining driver when the removed one was primary (verifies driver-block#ac:removing-primary-reassigns-primary)', () => {
    const after = removeDriverWithReassignment([mk('d1', true), mk('d2', false)], 'd1');
    expect(after.map((d) => d.id)).toEqual(['d2']);
    expect(after.filter((d) => d.isPrimary).map((d) => d.id)).toEqual(['d2']);
  });

  it('leaves the primary untouched when a non-primary driver is removed', () => {
    const after = removeDriverWithReassignment([mk('d1', true), mk('d2', false)], 'd2');
    expect(after.filter((d) => d.isPrimary).map((d) => d.id)).toEqual(['d1']);
  });
});

describe('validateDriversStep', () => {
  const nonDriving: IProposer = {
    email: 'pat@example.com',
    phone: '+353870000001',
    firstName: 'Pat',
    lastName: 'Murphy',
  };

  it('accepts a non-driving proposer who keeps contact while a driver is primary (verifies driver-block#ac:non-driving-proposer-supported)', () => {
    expect(() => validateDriversStep({ proposer: nonDriving, drivers: [mk('d1', true)] })).not.toThrow();
  });

  it('rejects when no driver is primary', () => {
    expect(() => validateDriversStep({ proposer: nonDriving, drivers: [mk('d1', false)] })).toThrow();
  });

  it('rejects a non-driving proposer missing contact details', () => {
    const noContact: IProposer = { email: '', phone: '', firstName: 'X', lastName: 'Y' };
    expect(() => validateDriversStep({ proposer: noContact, drivers: [mk('d1', true)] })).toThrow();
  });

  it('rejects a driving proposer whose driverId is not in the list', () => {
    const driving: IProposer = { email: 'a@b.com', phone: '+353870000000', driverId: 'ghost' };
    expect(() => validateDriversStep({ proposer: driving, drivers: [mk('d1', true)] })).toThrow();
  });
});
