import { Provider } from '@angular/core';
import { REQUOTER_SERVICE } from '@sneat/extension-requoter-contract';
import { ListService } from './services';

// Registers the concrete ListService and binds it to the REQUOTER_SERVICE token so
// consumers depend only on the IRequoterService contract. Wired in at app bootstrap
// (consumers do not import this factory directly).
export function provideRequoterInternal(): Provider[] {
  return [ListService, { provide: REQUOTER_SERVICE, useExisting: ListService }];
}
