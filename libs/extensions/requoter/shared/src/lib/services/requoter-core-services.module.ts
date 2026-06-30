import { NgModule } from '@angular/core';
import {
  IRequoterAppStateService,
  RequoterAppStateService,
} from './requoter-app-state.service';

// Provides the template UI-state service. The concrete ListService is no longer
// provided here — it is bound to the REQUOTER_SERVICE contract token by
// provideRequoterInternal() at app bootstrap (the app is the composition root).
@NgModule({
  providers: [
    {
      provide: IRequoterAppStateService,
      useClass: RequoterAppStateService,
    },
  ],
})
export class RequoterCoreServicesModule {}
