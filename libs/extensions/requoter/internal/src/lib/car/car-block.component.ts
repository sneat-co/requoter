import {
	Component,
	computed,
	CUSTOM_ELEMENTS_SCHEMA,
	effect,
	model,
	output,
} from '@angular/core';
import { IOnboardCar } from '@sneat/extension-requoter-contract';
import { validateCar } from './car-form';

/**
 * Collect the car to be insured for the onboarding flow.
 *
 * Unlike the drivers block (which picks EXISTING people from contactus), the car
 * in onboarding is NEW and is created server-side by the requoter onboard
 * endpoint — so this block is a plain details form over the contract's
 * `IOnboardCar`, with no cross-extension service dependency. (When the assetus
 * frontend contract publishes an asset-service token + a vehicle picker, a
 * "pick an existing vehicle" affordance can be added contract-only, mirroring
 * the drivers block — that's a follow-up, not an extension→extension impl import.)
 *
 * Validation lives in the pure `validateCar` helper so it is unit-tested and can
 * also guard a wizard "Next" button.
 */
@Component({
	selector: 'requoter-car-block',
	standalone: true,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	template: `
		<ion-list>
			<ion-list-header>Your car</ion-list-header>
			<ion-item>
				<ion-input
					label="Name / nickname"
					labelPlacement="stacked"
					placeholder="e.g. Family car"
					[value]="$car().name"
					(ionInput)="setField('name', value($event))"
				/>
			</ion-item>
			<ion-item>
				<ion-input
					label="Make"
					labelPlacement="stacked"
					placeholder="e.g. Toyota"
					[value]="$car().make"
					(ionInput)="setField('make', value($event))"
				/>
			</ion-item>
			<ion-item>
				<ion-input
					label="Model"
					labelPlacement="stacked"
					placeholder="e.g. Corolla"
					[value]="$car().model"
					(ionInput)="setField('model', value($event))"
				/>
			</ion-item>
			<ion-item>
				<ion-input
					label="Registration"
					labelPlacement="stacked"
					placeholder="e.g. AB12 CDE"
					[value]="$car().reg"
					(ionInput)="setField('reg', value($event))"
				/>
			</ion-item>
			<ion-item>
				<ion-input
					type="number"
					label="Year"
					labelPlacement="stacked"
					placeholder="e.g. 2019"
					[value]="$car().year"
					(ionInput)="setYear(value($event))"
				/>
			</ion-item>
		</ion-list>
		@if (!$validation().isValid) {
			<ion-note color="danger">
				@for (e of $validation().errors; track e) {
					<div>{{ e }}</div>
				}
			</ion-note>
		}
	`,
})
export class CarBlockComponent {
	readonly $car = model<IOnboardCar>({ name: '' });
	readonly validityChange = output<boolean>();

	readonly $validation = computed(() => validateCar(this.$car()));

	constructor() {
		// Keep the host (wizard step) informed whether the car is complete enough.
		effect(() => this.validityChange.emit(this.$validation().isValid));
	}

	/** Extract the string value from an ion-input event. */
	value(event: Event): string {
		return (event as CustomEvent<{ value?: string | null }>).detail?.value ?? '';
	}

	setField<K extends keyof IOnboardCar>(key: K, value: IOnboardCar[K]): void {
		this.$car.update((car) => ({ ...car, [key]: value }));
	}

	/** Year needs numeric coercion; blank clears it. */
	setYear(raw: string): void {
		const year = raw.trim() ? Number(raw) : undefined;
		this.$car.update((car) => ({ ...car, year }));
	}
}
