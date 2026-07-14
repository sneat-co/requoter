import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
	CONTACTUS_SPACE_SERVICE,
	IContactWithBrief,
} from '@sneat/extension-contactus-contract';
import { IDriver } from '@sneat/extension-requoter-contract';
import { of } from 'rxjs';
import { DriversBlockComponent } from './drivers-block.component';

const contact = (id: string, firstName: string): IContactWithBrief =>
	({ id, brief: { type: 'person', names: { firstName, lastName: 'Doe' } } }) as IContactWithBrief;

const driver = (id: string, isPrimary: boolean): IDriver => ({
	id,
	contactId: id,
	firstName: 'A',
	lastName: 'B',
	dateOfBirth: '',
	licence: { type: 'full', number: '', yearsHeld: 0, countryOfIssue: '' },
	occupation: { title: '', employmentStatus: 'employed' },
	ncbYears: 0,
	isPrimary,
});

function setup(contacts: IContactWithBrief[] = []): ComponentFixture<DriversBlockComponent> {
	TestBed.configureTestingModule({
		imports: [DriversBlockComponent],
		providers: [
			{
				provide: CONTACTUS_SPACE_SERVICE,
				useValue: {
					watchContactBriefs: () => of(contacts),
					watchSpaceModuleRecord: () => of({ id: 's1' }),
				},
			},
		],
		schemas: [CUSTOM_ELEMENTS_SCHEMA],
	}).overrideComponent(DriversBlockComponent, { set: { template: '' } });
	const fixture = TestBed.createComponent(DriversBlockComponent);
	fixture.componentRef.setInput('$space', { id: 's1' });
	fixture.detectChanges();
	return fixture;
}

describe('DriversBlockComponent', () => {
	it('adds a Space contact as a driver; the first one is primary', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;
		let emitted: readonly IDriver[] = [];
		cmp.driversChange.subscribe((d) => (emitted = d));

		cmp.addAsDriver(contact('c1', 'Jane'));

		expect(emitted.map((d) => d.contactId)).toEqual(['c1']);
		expect(emitted[0].isPrimary).toBe(true);
		expect(emitted[0].firstName).toBe('Jane');
	});

	it('does not add the same contact twice', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;
		fixture.componentRef.setInput('$drivers', [driver('c1', true)]);
		fixture.detectChanges();
		let emitted: readonly IDriver[] | undefined;
		cmp.driversChange.subscribe((d) => (emitted = d));

		cmp.addAsDriver(contact('c1', 'Jane'));

		expect(emitted).toBeUndefined();
	});

	it('switches the primary driver', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;
		fixture.componentRef.setInput('$drivers', [driver('d1', true), driver('d2', false)]);
		fixture.detectChanges();
		let emitted: readonly IDriver[] = [];
		cmp.driversChange.subscribe((d) => (emitted = d));

		cmp.setPrimary('d2');

		expect(emitted.filter((d) => d.isPrimary).map((d) => d.id)).toEqual(['d2']);
	});

	it('removes a driver, reassigning primary', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;
		fixture.componentRef.setInput('$drivers', [driver('d1', true), driver('d2', false)]);
		fixture.detectChanges();
		let emitted: readonly IDriver[] = [];
		cmp.driversChange.subscribe((d) => (emitted = d));

		cmp.remove('d1');

		expect(emitted.map((d) => d.id)).toEqual(['d2']);
		expect(emitted[0].isPrimary).toBe(true);
	});

	it('exposes only persons not already drivers as available to add', () => {
		const fixture = setup([contact('c1', 'Jane'), contact('c2', 'John')]);
		const cmp = fixture.componentInstance;
		fixture.componentRef.setInput('$drivers', [driver('c1', true)]);
		fixture.detectChanges();

		expect(cmp.$available().map((c) => c.id)).toEqual(['c2']);
	});
});
