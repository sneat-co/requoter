import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { SpaceBaseComponent } from '@sneat/space-components';

/**
 * Minimal profile-details page — the real exit screen onboarding redirects to
 * after a successful submit (`profile/:profileID`), so the create flow never
 * dead-ends on the form or a 404.
 *
 * This is intentionally a stub: the rich details view (autofilled sections,
 * quote actions) is owned by the `profile-autofill-review` feature. It confirms
 * the profile was created, shows its id, and offers a way back to the space so
 * the screen is a wired, non-orphan destination today.
 */
@Component({
  selector: 'requoter-profile-details-page',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Your quote profile</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-header>
          <ion-card-title>Profile created ✅</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p>
            Your quote profile is set up. The full details view — with the
            autofilled cover, drivers and vehicle — is coming soon.
          </p>
          @if ($profileID()) {
            <p><small>Profile ID: {{ $profileID() }}</small></p>
          }
          <ion-button expand="block" (click)="goToLists()">
            Go to my lists
          </ion-button>
        </ion-card-content>
      </ion-card>
    </ion-content>
  `,
})
export class ProfileDetailsPageComponent extends SpaceBaseComponent {
  protected readonly $profileID = signal<string | undefined>(undefined);

  constructor() {
    super();
    this.$profileID.set(
      this.route.snapshot.paramMap.get('profileID') ?? undefined,
    );
  }

  protected goToLists(): void {
    void this.navigateForwardToSpacePage('lists', { replaceUrl: true });
  }
}
