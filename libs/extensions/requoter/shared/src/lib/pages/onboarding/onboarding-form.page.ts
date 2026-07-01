import {
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  signal,
} from '@angular/core';
import {
  IAddress,
  IOnboardDriver,
  IOnboardInsurance,
  IVehicleRef,
  REQUOTER_ONBOARD_SERVICE,
} from '@sneat/extension-requoter-contract';
import { SpaceBaseComponent } from '@sneat/space-components';
import { CarStepComponent } from '../car-step/car-step.component';
import { buildOnboardRequest } from './build-onboard-request';
import { carFromVehicleRef } from './car-from-vehicle-ref';
import { submitOnboarding } from './submit-onboarding';

/**
 * Simplified single-form MVP onboarding (onboarding-wizard-flow).
 *
 * One page presents **Car**, **Drivers**, **Address** and **Cover** (current
 * insurance) sections — no wizard steps, no back/next — and submits ONCE to
 * `POST /v0/requoter/onboard` via the injected {@link REQUOTER_ONBOARD_SERVICE}
 * (contract token; the impl lives in `-internal`, so this shared page imports
 * only the contract). On success it redirects to the new profile's details page
 * with `replaceUrl`; on failure it keeps every entered value and shows the error.
 *
 * The **Car** section is the {@link CarStepComponent}, which creates/selects a
 * real Assetus vehicle asset (via `REQUOTER_VEHICLE_SERVICE`) and emits an
 * {@link IVehicleRef}. The onboard request then REFERENCES that asset by
 * `car.assetID` (see {@link carFromVehicleRef}) instead of the backend creating
 * the car from form fields — the car is picked/created before submit, so the
 * onboarding route carries the route-scoped vehicle-service providers.
 *
 * The testable logic lives in the pure `buildOnboardRequest` (assembly) and
 * `submitOnboarding` (submit-once / redirect / keep-input) helpers — this class
 * is the thin Angular shell that binds the sections and reflects submit state.
 *
 * NOTE: the Address section is captured for the profile draft but is not part of
 * the MVP onboard request (the backend `OnboardRequest` has no address field);
 * persisting it is a profile-autofill-review follow-up.
 */
@Component({
  selector: 'requoter-onboarding-form-page',
  standalone: true,
  imports: [CarStepComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-menu-button /></ion-buttons>
        <ion-title>Get a quote</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <requoter-car-step
        [$space]="$space()"
        (vehicleSelected)="onVehicleSelected($event)"
      />
      @if ($vehicleRef(); as ref) {
        <ion-item lines="none" color="light">
          <ion-icon slot="start" name="checkmark-circle" color="success" />
          <ion-label>Selected: {{ carLabel(ref) }}</ion-label>
        </ion-item>
      }

      <ion-list>
        <ion-list-header>Drivers</ion-list-header>
        @for (driver of $drivers(); track $index) {
          <ion-item>
            <ion-input
              label="First name"
              labelPlacement="stacked"
              [value]="driver.firstName"
              (ionInput)="setDriver($index, 'firstName', value($event))"
            />
            <ion-input
              label="Last name"
              labelPlacement="stacked"
              [value]="driver.lastName"
              (ionInput)="setDriver($index, 'lastName', value($event))"
            />
            <ion-checkbox
              slot="end"
              [checked]="!!driver.isPrimary"
              (ionChange)="setPrimary($index)"
              >Primary</ion-checkbox
            >
            @if ($drivers().length > 1) {
              <ion-button
                slot="end"
                fill="clear"
                color="medium"
                (click)="removeDriver($index)"
                >Remove</ion-button
              >
            }
          </ion-item>
        }
        <ion-item>
          <ion-button fill="clear" (click)="addDriver()">+ Add driver</ion-button>
        </ion-item>
      </ion-list>

      <ion-list>
        <ion-list-header>Address</ion-list-header>
        <ion-item>
          <ion-input
            label="Address line 1"
            labelPlacement="stacked"
            [value]="$address().line1"
            (ionInput)="setAddress('line1', value($event))"
          />
        </ion-item>
        <ion-item>
          <ion-input
            label="Town"
            labelPlacement="stacked"
            [value]="$address().town"
            (ionInput)="setAddress('town', value($event))"
          />
        </ion-item>
        <ion-item>
          <ion-input
            label="County"
            labelPlacement="stacked"
            [value]="$address().county"
            (ionInput)="setAddress('county', value($event))"
          />
        </ion-item>
        <ion-item>
          <ion-input
            label="Eircode"
            labelPlacement="stacked"
            [value]="$address().eircode"
            (ionInput)="setAddress('eircode', value($event))"
          />
        </ion-item>
      </ion-list>

      <ion-list>
        <ion-list-header>Cover — your current insurance</ion-list-header>
        <ion-item>
          <ion-input
            label="Insurer"
            labelPlacement="stacked"
            [value]="$insurance().insurer"
            (ionInput)="setInsurance('insurer', value($event))"
          />
        </ion-item>
        <ion-item>
          <ion-input
            label="Policy number"
            labelPlacement="stacked"
            [value]="$insurance().policyNumber"
            (ionInput)="setInsurance('policyNumber', value($event))"
          />
        </ion-item>
        <ion-item>
          <ion-input
            type="date"
            label="Renewal date"
            labelPlacement="stacked"
            [value]="$insurance().renewalDate"
            (ionInput)="setInsurance('renewalDate', value($event))"
          />
        </ion-item>
      </ion-list>

      @if ($status() === 'error') {
        <ion-note color="danger" class="ion-padding">{{ $errorText() }}</ion-note>
      }

      <ion-button
        expand="block"
        class="ion-margin-top"
        [disabled]="!$canSubmit()"
        (click)="submit()"
      >
        {{ $status() === 'submitting' ? 'Submitting…' : 'Get my quote' }}
      </ion-button>
    </ion-content>
  `,
})
export class OnboardingFormPageComponent extends SpaceBaseComponent {
  private readonly onboardService = inject(REQUOTER_ONBOARD_SERVICE);

  /** The car chosen in the Car step — a real Assetus asset, referenced by id. */
  readonly $vehicleRef = signal<IVehicleRef | undefined>(undefined);
  readonly $drivers = signal<IOnboardDriver[]>([
    { firstName: '', lastName: '', isPrimary: true },
  ]);
  readonly $address = signal<IAddress>({ line1: '', town: '', county: '' });
  readonly $insurance = signal<IOnboardInsurance>({});

  readonly $status = signal<'idle' | 'submitting' | 'error'>('idle');
  readonly $errorText = signal('');

  /** A named driver plus a valid car is the minimum the backend will accept. */
  readonly $hasNamedDriver = computed(() =>
    this.$drivers().some(
      (d) => !!d.firstName?.trim() || !!d.lastName?.trim(),
    ),
  );
  readonly $canSubmit = computed(
    () =>
      !!this.$vehicleRef() &&
      this.$hasNamedDriver() &&
      this.$status() !== 'submitting',
  );

  constructor() {
    super();
  }

  /** Record the car the Car step created/selected. */
  onVehicleSelected(ref: IVehicleRef): void {
    this.$vehicleRef.set(ref);
  }

  /** Short display of the selected car for the confirmation line. */
  carLabel(ref: IVehicleRef): string {
    const dc = ref.displayCache;
    return [dc.make, dc.model].filter(Boolean).join(' ') || dc.reg || 'Your car';
  }

  /** Extract the string value from an ion-input/date event. */
  value(event: Event): string {
    return (event as CustomEvent<{ value?: string | null }>).detail?.value ?? '';
  }

  setDriver(index: number, key: 'firstName' | 'lastName', value: string): void {
    this.$drivers.update((drivers) =>
      drivers.map((d, i) => (i === index ? { ...d, [key]: value } : d)),
    );
  }

  /** Exactly one primary — checking a row clears the others. */
  setPrimary(index: number): void {
    this.$drivers.update((drivers) =>
      drivers.map((d, i) => ({ ...d, isPrimary: i === index })),
    );
  }

  addDriver(): void {
    this.$drivers.update((drivers) => [
      ...drivers,
      { firstName: '', lastName: '' },
    ]);
  }

  removeDriver(index: number): void {
    this.$drivers.update((drivers) => {
      const next = drivers.filter((_, i) => i !== index);
      // Keep exactly one primary if the removed row was it.
      if (next.length && !next.some((d) => d.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  }

  setAddress<K extends keyof IAddress>(key: K, value: string): void {
    this.$address.update((a) => ({ ...a, [key]: value }));
  }

  setInsurance<K extends keyof IOnboardInsurance>(key: K, value: string): void {
    this.$insurance.update((ins) => ({ ...ins, [key]: value }));
  }

  async submit(): Promise<void> {
    const spaceID = this.$spaceID();
    const vehicleRef = this.$vehicleRef();
    if (!spaceID || !vehicleRef || !this.$canSubmit()) {
      return;
    }
    this.$status.set('submitting');
    const request = buildOnboardRequest(spaceID, {
      car: carFromVehicleRef(vehicleRef),
      drivers: this.$drivers(),
      insurance: this.$insurance(),
    });
    const outcome = await submitOnboarding(
      this.onboardService,
      request,
      (path, opts) => this.navigateForwardToSpacePage(path, opts),
    );
    if (outcome.status === 'error') {
      this.$status.set('error');
      this.$errorText.set(
        'Sorry, we could not create your quote. Your details are kept — please try again.',
      );
    }
    // On success the page navigates away (replaceUrl); no state reset needed.
  }
}
