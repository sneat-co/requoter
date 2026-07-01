import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IOnboardCar } from '@sneat/extension-requoter-contract';
import { CarBlockComponent } from './car-block.component';

function setup(car?: IOnboardCar): ComponentFixture<CarBlockComponent> {
	TestBed.configureTestingModule({
		imports: [CarBlockComponent],
		schemas: [CUSTOM_ELEMENTS_SCHEMA],
	}).overrideComponent(CarBlockComponent, { set: { template: '' } });
	const fixture = TestBed.createComponent(CarBlockComponent);
	if (car) {
		fixture.componentRef.setInput('$car', car);
	}
	fixture.detectChanges();
	return fixture;
}

describe('CarBlockComponent', () => {
	it('updates a field on the car model', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;

		cmp.setField('make', 'Toyota');

		expect(cmp.$car().make).toBe('Toyota');
	});

	it('coerces the year to a number and clears it when blank', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;

		cmp.setYear('2019');
		expect(cmp.$car().year).toBe(2019);

		cmp.setYear('');
		expect(cmp.$car().year).toBeUndefined();
	});

	it('emits validity when the car becomes identifiable', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;

		// Empty car starts invalid.
		expect(cmp.$validation().isValid).toBe(false);

		const emitted: boolean[] = [];
		cmp.validityChange.subscribe((v) => emitted.push(v));

		cmp.setField('name', 'Family car');
		fixture.detectChanges();

		// A validity emission fires and the car is now valid.
		expect(cmp.$validation().isValid).toBe(true);
		expect(emitted[emitted.length - 1]).toBe(true);
	});

	it('reads the value out of an ion-input CustomEvent', () => {
		const fixture = setup();
		const cmp = fixture.componentInstance;
		const event = new CustomEvent('ionInput', { detail: { value: 'Corolla' } });

		expect(cmp.value(event)).toBe('Corolla');
	});
});
