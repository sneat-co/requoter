import { IVehicleRef } from '@sneat/extension-requoter-contract';
import {
  convertToOwned,
  isCommitmentForSurpriseless,
  isReminderEligible,
} from './vehicle-eligibility';

function ref(ownership: IVehicleRef['ownership']): IVehicleRef {
  return {
    assetId: 'a1',
    ownership,
    displayCache: { make: 'Toyota', model: 'Corolla', reg: '', year: 2019 },
  };
}

describe('vehicle eligibility', () => {
  it('an owned car is reminder-eligible', () => {
    expect(isReminderEligible(ref('owned'))).toBe(true);
  });

  it('a prospective car is NOT reminder-eligible', () => {
    expect(isReminderEligible(ref('prospective'))).toBe(false);
  });

  it('only an owned car is a Surpriseless commitment', () => {
    expect(isCommitmentForSurpriseless(ref('owned'))).toBe(true);
    expect(isCommitmentForSurpriseless(ref('prospective'))).toBe(false);
  });

  it('converting a prospective car to owned makes it reminder-eligible', () => {
    const prospective = ref('prospective');
    const owned = convertToOwned(prospective);
    expect(owned.ownership).toBe('owned');
    expect(isReminderEligible(owned)).toBe(true);
    // input is untouched
    expect(prospective.ownership).toBe('prospective');
  });
});
