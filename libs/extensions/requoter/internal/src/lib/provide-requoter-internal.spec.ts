import {
  REQUOTER_ONBOARD_SERVICE,
  REQUOTER_SERVICE,
} from '@sneat/extension-requoter-contract';
import { ListService, RequoterOnboardService } from './services';
import { provideRequoterInternal } from './provide-requoter-internal';

describe('provideRequoterInternal', () => {
  it('provides ListService and binds it to REQUOTER_SERVICE', () => {
    const providers = provideRequoterInternal();
    expect(providers).toContain(ListService);
    expect(providers).toContainEqual({
      provide: REQUOTER_SERVICE,
      useExisting: ListService,
    });
  });

  // The register function binds EVERY contract token in one place.
  it('provides RequoterOnboardService and binds it to REQUOTER_ONBOARD_SERVICE', () => {
    const providers = provideRequoterInternal();
    expect(providers).toContain(RequoterOnboardService);
    expect(providers).toContainEqual({
      provide: REQUOTER_ONBOARD_SERVICE,
      useExisting: RequoterOnboardService,
    });
  });
});
