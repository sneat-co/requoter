import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SpaceBaseComponent } from '@sneat/space-components';

interface IMockQuote {
  readonly id: string;
  readonly car: string;
  readonly insurer: string;
  readonly renews: string;
  readonly premium: string;
  readonly status: 'active' | 'draft';
}

// The requoter extension's MAIN page within a space (space/:type/:id/requoter):
// the signed-in quotes dashboard. Shows a MOCK list of quotes and a "Create a new
// quote" button that launches onboarding IN THIS SPACE. The space is known from
// the route, so there is no space picker. `/`, `/my` and `/my/quotes` redirect
// here for the user's active-or-family space via spaceHomeRedirectGuard.
@Component({
  selector: 'requoter-quotes-page',
  standalone: true,
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ion-header>
      <ion-toolbar color="light">
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>My quotes</ion-title>
        <ion-buttons slot="end">
          <ion-button routerLink="/my/profile" title="Profile">
            <ion-icon slot="icon-only" name="person-circle-outline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-button expand="block" (click)="createQuote()">
        <ion-icon slot="start" name="add" />
        Create a new quote
      </ion-button>

      <ion-list>
        <ion-list-header>Your quotes</ion-list-header>
        @for (q of quotes; track q.id) {
          <ion-item button>
            <ion-icon slot="start" name="car-outline" />
            <ion-label>
              <h2>{{ q.car }}</h2>
              <p>{{ q.insurer }} · renews {{ q.renews }}</p>
            </ion-label>
            <ion-badge
              slot="end"
              [color]="q.status === 'draft' ? 'medium' : 'success'"
            >
              {{ q.status === 'draft' ? 'Draft' : q.premium }}
            </ion-badge>
          </ion-item>
        }
      </ion-list>

      <ion-note color="medium" class="ion-padding">
        Mock data — quotes dashboard stub.
      </ion-note>
    </ion-content>
  `,
})
export class RequoterQuotesPageComponent extends SpaceBaseComponent {
  readonly quotes: readonly IMockQuote[] = [
    {
      id: 'q1',
      car: 'Toyota Corolla (12-D-3456)',
      insurer: 'AXA',
      renews: '15 Jan 2027',
      premium: '€480/yr',
      status: 'active',
    },
    {
      id: 'q2',
      car: 'VW Golf (14-C-1122)',
      insurer: 'Aviva',
      renews: '3 Mar 2027',
      premium: '€610/yr',
      status: 'active',
    },
    {
      id: 'q3',
      car: 'Ford Focus (16-KE-889)',
      insurer: '—',
      renews: '—',
      premium: '',
      status: 'draft',
    },
  ];

  constructor() {
    super();
  }

  /** Launch the onboarding wizard in THIS space — no space prompt needed. */
  createQuote(): void {
    this.navigateForwardToSpacePage('onboarding').catch(
      this.errorLogger.logErrorHandler('failed to open the new-quote wizard'),
    );
  }
}
