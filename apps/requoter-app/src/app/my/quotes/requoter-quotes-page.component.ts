import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  ActionSheetController,
  ToastController,
} from '@ionic/angular/standalone';
import { SneatUserService } from '@sneat/auth-core';
import { readCurrentSpace } from '@sneat/core';
import { IQuoteSpace, resolveQuoteTarget } from './resolve-quote-target';

interface IMockQuote {
  readonly id: string;
  readonly car: string;
  readonly insurer: string;
  readonly renews: string;
  readonly premium: string;
  readonly status: 'active' | 'draft';
}

// STUB: the signed-in "My quotes" dashboard. Shows a MOCK list of quotes and a
// "Create a new quote" button. The list is hard-coded placeholder data; the
// create action is wired to the real space-scoped onboarding flow (the mock
// quotes are the follow-up). `/`, `/my` and `/my/` all redirect here (see
// app.routes.ts).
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
export class RequoterQuotesPageComponent {
  private readonly userService = inject(SneatUserService);
  private readonly router = inject(Router);
  private readonly actionSheetCtrl = inject(ActionSheetController);
  private readonly toastCtrl = inject(ToastController);

  private readonly $userState = toSignal(this.userService.userState);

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

  /**
   * Launch the onboarding flow for a quote. Onboarding is space-scoped, so we
   * resolve the target space from the user's spaces + the persisted current
   * space (see {@link resolveQuoteTarget}): one space → go straight in; several
   * → let the user pick; none → tell them to create a space first.
   */
  async createQuote(): Promise<void> {
    const target = resolveQuoteTarget(this.userSpaces(), readCurrentSpace());
    switch (target.action) {
      case 'onboard':
        await this.goToOnboarding(target.space);
        break;
      case 'pick':
        await this.pickSpace(target.spaces);
        break;
      case 'no-space':
        await this.presentNoSpaceToast();
        break;
    }
  }

  /** The current user's spaces, reduced to {id, type, title}. */
  private userSpaces(): IQuoteSpace[] {
    const spaces = this.$userState()?.record?.spaces ?? {};
    return Object.entries(spaces).map(([id, brief]) => ({
      id,
      type: brief.type,
      title: brief.title,
    }));
  }

  private goToOnboarding(space: IQuoteSpace): Promise<boolean> {
    return this.router.navigate(['/space', space.type, space.id, 'onboarding']);
  }

  private async pickSpace(spaces: readonly IQuoteSpace[]): Promise<void> {
    const sheet = await this.actionSheetCtrl.create({
      header: 'Which space is this quote for?',
      buttons: [
        ...spaces.map((s) => ({
          text: s.title,
          handler: () => {
            void this.goToOnboarding(s);
          },
        })),
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  private async presentNoSpaceToast(): Promise<void> {
    const toast = await this.toastCtrl.create({
      message: 'You need a space before you can create a quote.',
      duration: 3000,
      color: 'warning',
    });
    await toast.present();
  }
}
