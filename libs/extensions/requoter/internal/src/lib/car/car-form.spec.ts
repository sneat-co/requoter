import { IOnboardCar } from '@sneat/extension-requoter-contract';
import { normalizeCar, validateCar } from './car-form';

describe('validateCar', () => {
	it('accepts a car identified by name only', () => {
		expect(validateCar({ name: 'Family car' }).isValid).toBe(true);
	});

	it('accepts a car identified by make + model only', () => {
		const car: IOnboardCar = { name: '', make: 'Toyota', model: 'Corolla' };
		expect(validateCar(car).isValid).toBe(true);
	});

	it('rejects a car with neither name nor make+model', () => {
		const result = validateCar({ name: '', make: 'Toyota' });
		expect(result.isValid).toBe(false);
		expect(result.errors).toContain('Enter the car name, or its make and model.');
	});

	it('rejects an implausible year', () => {
		const result = validateCar({ name: 'Car', year: 1800 });
		expect(result.isValid).toBe(false);
		expect(result.errors.some((e) => e.includes('year'))).toBe(true);
	});

	it('rejects negative annual mileage', () => {
		const result = validateCar({ name: 'Car', annualMileage: -5 });
		expect(result.isValid).toBe(false);
	});
});

describe('normalizeCar', () => {
	it('trims fields and drops empty optionals', () => {
		const car: IOnboardCar = {
			name: '  Family car ',
			make: '  Toyota ',
			model: '',
			reg: '   ',
		};
		const result = normalizeCar(car);
		expect(result.name).toBe('Family car');
		expect(result.make).toBe('Toyota');
		expect(result.model).toBeUndefined();
		expect(result.reg).toBeUndefined();
	});

	it('derives a display name from make + model when name is blank', () => {
		const result = normalizeCar({ name: '', make: 'Toyota', model: 'Corolla' });
		expect(result.name).toBe('Toyota Corolla');
	});
});
