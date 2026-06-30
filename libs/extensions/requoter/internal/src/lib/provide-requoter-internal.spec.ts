import { REQUOTER_SERVICE } from '@sneat/extension-requoter-contract';
import { ListService } from './services';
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
});
