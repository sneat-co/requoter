import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { filter, switchMap, take } from 'rxjs/operators';
import { ISpaceContext } from '@sneat/space-models';
import { SpaceBaseComponent } from '@sneat/space-components';
import {
  IProfileView,
  REQUOTER_PROFILE_SERVICE,
} from '@sneat/extension-requoter-contract';
import { IOnboardingNavState } from './build-profile-view';

/**
 * Profile-details page — the exit screen onboarding redirects to after a
 * successful submit (`profile/:profileID`), so the create flow never dead-ends.
 *
 * Data source (per the profile-store decision — thin FillLess composition, no GET
 * endpoint): the freshly-created profile arrives as router navigation state and
 * renders immediately; on a cold load the view is composed by reading the stored
 * profile + its referenced Assetus car/insurance and Contactus drivers directly
 * from Firestore via the repointable {@link REQUOTER_PROFILE_SERVICE}. The page
 * depends on the contract token only; the impl + its Assetus dependency are
 * provided lazily by `requoterProfileRoutes` (route-scoped, not app root).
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
      @if ($view(); as view) {
        <ion-card>
          <ion-card-header>
            <ion-card-title>Profile created ✅</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            Your quote profile is set up.
          </ion-card-content>
        </ion-card>

        <ion-list>
          <ion-list-header>Car</ion-list-header>
          <ion-item>
            <ion-label>
              <h2>{{ carTitle(view) }}</h2>
              @if (view.vehicle?.displayCache?.reg) {
                <p>Reg: {{ view.vehicle?.displayCache?.reg }}</p>
              }
              @if (view.vehicle) {
                <ion-badge>{{ view.vehicle.ownership }}</ion-badge>
              }
            </ion-label>
          </ion-item>
        </ion-list>

        <ion-list>
          <ion-list-header>Drivers</ion-list-header>
          @for (d of view.drivers; track d.contactID) {
            <ion-item>
              <ion-label>{{ d.name }}</ion-label>
            </ion-item>
          } @empty {
            <ion-item><ion-label color="medium">No drivers</ion-label></ion-item>
          }
        </ion-list>

        @if (view.insurance; as ins) {
          <ion-list>
            <ion-list-header>Cover — current insurance</ion-list-header>
            @if (ins.insurer) {
              <ion-item><ion-label>Insurer<p>{{ ins.insurer }}</p></ion-label></ion-item>
            }
            @if (ins.policyNumber) {
              <ion-item><ion-label>Policy number<p>{{ ins.policyNumber }}</p></ion-label></ion-item>
            }
            @if (ins.renewalDate) {
              <ion-item><ion-label>Renewal date<p>{{ ins.renewalDate }}</p></ion-label></ion-item>
            }
          </ion-list>
        }

        @if (view.annualMileage || view.classOfUse || view.coverStartDate) {
          <ion-list>
            <ion-list-header>Usage</ion-list-header>
            @if (view.coverStartDate) {
              <ion-item><ion-label>Cover start<p>{{ view.coverStartDate }}</p></ion-label></ion-item>
            }
            @if (view.annualMileage) {
              <ion-item><ion-label>Annual mileage<p>{{ view.annualMileage }}</p></ion-label></ion-item>
            }
            @if (view.classOfUse) {
              <ion-item><ion-label>Class of use<p>{{ view.classOfUse }}</p></ion-label></ion-item>
            }
          </ion-list>
        }
      } @else {
        <ion-list>
          <ion-item><ion-label color="medium">Loading your profile…</ion-label></ion-item>
        </ion-list>
      }

      <ion-button expand="block" class="ion-margin-top" (click)="goToLists()">
        Go to my lists
      </ion-button>
    </ion-content>
  `,
})
export class ProfileDetailsPageComponent extends SpaceBaseComponent {
  private readonly profileService = inject(REQUOTER_PROFILE_SERVICE);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly $view = signal<IProfileView | undefined>(undefined);

  constructor() {
    super();
    const profileID = this.route.snapshot.paramMap.get('profileID') ?? undefined;

    // Fast path: the freshly-created profile passed as navigation state.
    const navState = history.state as Partial<IOnboardingNavState> | null;
    if (navState?.profileView) {
      this.$view.set(navState.profileView);
      return;
    }

    // Cold load: compose the view from Firestore once the space resolves.
    if (!profileID) {
      return;
    }
    toObservable(this.$space)
      .pipe(
        filter((s): s is ISpaceContext => !!s?.id),
        take(1),
        switchMap((space) =>
          this.profileService.watchProfileView(space, profileID),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((view) => this.$view.set(view));
  }

  protected carTitle(view: IProfileView): string {
    const dc = view.vehicle?.displayCache;
    const makeModel = [dc?.make, dc?.model].filter(Boolean).join(' ');
    return view.vehicleName || makeModel || 'Your car';
  }

  protected goToLists(): void {
    void this.navigateForwardToSpacePage('lists', { replaceUrl: true });
  }
}
