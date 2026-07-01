import {
	Component,
	computed,
	CUSTOM_ELEMENTS_SCHEMA,
	inject,
	input,
	output,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
	CONTACTUS_SPACE_SERVICE,
	IContactWithBrief,
} from '@sneat/extension-contactus-contract';
import { IDriver } from '@sneat/extension-requoter-contract';
import { ISpaceContext } from '@sneat/space-models';
import { of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import {
	addDriver,
	CannotRemoveOnlyDriverError,
	removeDriverWithReassignment,
	switchPrimary,
} from './drivers-list';

/**
 * Manage the profile's drivers as a single list, selecting them from the Space's
 * existing people.
 *
 * CROSS-EXTENSION RULE: this imports ONLY `@sneat/extension-contactus-contract`
 * (the CONTACTUS_SPACE_SERVICE token + contact types) — never contactus's
 * `-shared`/`-internal` implementation. So we reuse contactus's contact model and
 * data (no rebuilding people management) while staying contract-clean. Each chosen
 * contact becomes an `IDriver` referencing it via `contactId`; the
 * insurance-specific fields (licence/occupation/NCB) are filled per-driver
 * elsewhere. List mutations use the already-tested pure functions in drivers-list.ts.
 *
 * (Reusing contactus's shared picker/list UI components would require either
 * app-level composition or a picker token added to contactus-contract; that's a
 * follow-up, not an extension→extension import.)
 */
@Component({
	selector: 'requoter-drivers-block',
	standalone: true,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	template: `
		@if ($available().length) {
			<ion-list>
				<ion-list-header>Add a driver from your contacts</ion-list-header>
				@for (c of $available(); track c.id) {
					<ion-item button (click)="addAsDriver(c)">
						<ion-label>{{ contactName(c) }}</ion-label>
						<ion-icon slot="end" name="add-outline" />
					</ion-item>
				}
			</ion-list>
		}
		<ion-list>
			<ion-list-header>Drivers</ion-list-header>
			@for (d of $drivers(); track d.id) {
				<ion-item>
					<ion-label>
						{{ d.firstName }} {{ d.lastName }}@if (d.isPrimary) {
							<ion-badge slot="end">primary</ion-badge>
						}
					</ion-label>
					<ion-button
						fill="clear"
						slot="end"
						[disabled]="d.isPrimary"
						(click)="setPrimary(d.id)"
						>Make primary</ion-button
					>
					<ion-button
						fill="clear"
						color="danger"
						slot="end"
						(click)="remove(d.id)"
						>Remove</ion-button
					>
				</ion-item>
			}
		</ion-list>
	`,
})
export class DriversBlockComponent {
	readonly $space = input<ISpaceContext>();
	readonly $drivers = input<readonly IDriver[]>([]);
	readonly driversChange = output<readonly IDriver[]>();

	private readonly contactusSpaceService = inject(CONTACTUS_SPACE_SERVICE);

	/** Person contacts in the Space, from the contactus CONTRACT service. */
	private readonly $contacts = toSignal(
		toObservable(this.$space).pipe(
			switchMap((space) =>
				space?.id
					? this.contactusSpaceService.watchContactBriefs(space.id)
					: of([] as readonly IContactWithBrief[]),
			),
		),
		{ initialValue: [] as readonly IContactWithBrief[] },
	);

	/** Persons not already added as drivers — the pick list. */
	readonly $available = computed<readonly IContactWithBrief[]>(() => {
		const driverContactIDs = new Set(
			this.$drivers()
				.map((d) => d.contactId)
				.filter((id): id is string => !!id),
		);
		return this.$contacts().filter(
			(c) => c.brief.type === 'person' && !driverContactIDs.has(c.id),
		);
	});

	contactName(c: IContactWithBrief): string {
		const names = c.brief.names;
		const full = [names?.firstName, names?.lastName].filter(Boolean).join(' ');
		return full || c.brief.title || c.id;
	}

	/** Add a Space contact as a driver (first one becomes primary). */
	addAsDriver(contact: IContactWithBrief): void {
		if (this.$drivers().some((d) => d.contactId === contact.id)) {
			return; // already a driver
		}
		const drivers = addDriver(
			this.$drivers(),
			driverFromContact(contact, this.$drivers().length === 0),
		);
		this.driversChange.emit(drivers);
	}

	/** Make the given driver the sole primary. */
	setPrimary(driverId?: string): void {
		if (!driverId) {
			return;
		}
		this.driversChange.emit(switchPrimary(this.$drivers(), driverId));
	}

	/** Remove a driver, promoting a replacement primary if needed; keeps the floor of one. */
	remove(driverId?: string): void {
		if (!driverId) {
			return;
		}
		try {
			this.driversChange.emit(
				removeDriverWithReassignment(this.$drivers(), driverId),
			);
		} catch (e) {
			if (!(e instanceof CannotRemoveOnlyDriverError)) {
				throw e;
			}
			// Can't remove the only driver — leave the list unchanged.
		}
	}
}

/** Build an IDriver from a chosen contactus contact (identity + primary flag). */
function driverFromContact(contact: IContactWithBrief, isPrimary: boolean): IDriver {
	const names = contact.brief.names;
	return {
		id: contact.id,
		contactId: contact.id,
		firstName: names?.firstName ?? '',
		lastName: names?.lastName ?? '',
		dateOfBirth: '',
		licence: { type: 'full', number: '', yearsHeld: 0, countryOfIssue: '' },
		occupation: { title: '', employmentStatus: 'employed' },
		ncbYears: 0,
		isPrimary,
	};
}
