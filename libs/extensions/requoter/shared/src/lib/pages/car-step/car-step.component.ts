import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs/operators';
import { of } from 'rxjs';
import { ISpaceContext } from '@sneat/space-models';
import {
  IVehicleRef,
  REQUOTER_VEHICLE_SERVICE,
  VehicleOwnership,
} from '@sneat/extension-requoter-contract';

/**
 * The onboarding **Car step**: choose owned vs prospective, then either pick an
 * existing car from the space or enter a new one — both delegating to Assetus via
 * the {@link REQUOTER_VEHICLE_SERVICE} contract token (no direct asset writes, no
 * duplicate on select). Emits the resulting {@link IVehicleRef}.
 *
 * Standalone/host-agnostic: give it a `$space`; the host provides the vehicle
 * service (route-scoped `provideRequoterVehicle()`), so this shared component
 * imports only the contract.
 */
@Component({
  selector: 'requoter-car-step',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ion-list>
      <ion-list-header>Your car</ion-list-header>
      <ion-radio-group
        [value]="$ownership()"
        (ionChange)="setOwnership($event)"
      >
        <ion-item>
          <ion-radio value="owned">A car I have</ion-radio>
        </ion-item>
        <ion-item>
          <ion-radio value="prospective">A car I'm considering</ion-radio>
        </ion-item>
      </ion-radio-group>
    </ion-list>

    @if ($ownership() === 'owned' && $vehicles().length) {
      <ion-list>
        <ion-list-header>Pick an existing car</ion-list-header>
        @for (v of $vehicles(); track v.assetId) {
          <ion-item button (click)="selectExisting(v)">
            <ion-label>{{ label(v) }}</ion-label>
          </ion-item>
        }
      </ion-list>
    }

    <ion-list>
      <ion-list-header>
        {{ $ownership() === 'owned' ? 'Or add a new car' : 'Add the car' }}
      </ion-list-header>
      <ion-item>
        <ion-input
          label="Make"
          labelPlacement="stacked"
          [value]="$make()"
          (ionInput)="$make.set(value($event))"
        />
      </ion-item>
      <ion-item>
        <ion-input
          label="Model"
          labelPlacement="stacked"
          [value]="$model()"
          (ionInput)="$model.set(value($event))"
        />
      </ion-item>
      <ion-item>
        <ion-input
          label="Registration"
          labelPlacement="stacked"
          [value]="$reg()"
          (ionInput)="$reg.set(value($event))"
        />
      </ion-item>
      <ion-item>
        <ion-input
          type="number"
          label="Year"
          labelPlacement="stacked"
          [value]="$year()"
          (ionInput)="$year.set(value($event))"
        />
      </ion-item>
    </ion-list>

    <ion-button
      expand="block"
      [disabled]="!canCreate()"
      (click)="createNew()"
    >
      {{ $ownership() === 'owned' ? 'Use this car' : 'Add this car' }}
    </ion-button>
  `,
})
export class CarStepComponent {
  private readonly vehicleService = inject(REQUOTER_VEHICLE_SERVICE);
  private readonly destroyRef = inject(DestroyRef);

  readonly $space = input<ISpaceContext>();
  readonly vehicleSelected = output<IVehicleRef>();

  readonly $ownership = signal<VehicleOwnership>('owned');
  readonly $make = signal('');
  readonly $model = signal('');
  readonly $reg = signal('');
  readonly $year = signal('');

  /** Existing vehicles in the space, offered for selection. */
  readonly $vehicles = signal<readonly IVehicleRef[]>([]);

  constructor() {
    toObservable(this.$space)
      .pipe(
        switchMap((space) =>
          space ? this.vehicleService.watchVehicles(space) : of([]),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((vehicles) => this.$vehicles.set(vehicles));
  }

  value(event: Event): string {
    return (event as CustomEvent<{ value?: string | null }>).detail?.value ?? '';
  }

  setOwnership(event: Event): void {
    const v = (event as CustomEvent<{ value?: VehicleOwnership }>).detail?.value;
    if (v) {
      this.$ownership.set(v);
    }
  }

  label(v: IVehicleRef): string {
    const dc = v.displayCache;
    return [dc.make, dc.model].filter(Boolean).join(' ') || dc.reg || v.assetId;
  }

  /** A new car needs at least a make (owned cars can also be picked from the list). */
  canCreate(): boolean {
    return !!this.$make().trim();
  }

  /** Pick an existing space car — routes through selectVehicle (no duplicate). */
  selectExisting(vehicle: IVehicleRef): void {
    const space = this.$space();
    if (!space) {
      return;
    }
    this.vehicleService
      .selectVehicle(space, vehicle.assetId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ref) => this.vehicleSelected.emit(ref));
  }

  /** Create a new car in Assetus with the chosen ownership, then emit its ref. */
  createNew(): void {
    const space = this.$space();
    if (!space || !this.canCreate()) {
      return;
    }
    const year = this.$year().trim() ? Number(this.$year()) : undefined;
    this.vehicleService
      .createVehicle(space, {
        make: this.$make().trim(),
        model: this.$model().trim() || undefined,
        reg: this.$reg().trim() || undefined,
        year,
        ownership: this.$ownership(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ref) => this.vehicleSelected.emit(ref));
  }
}
