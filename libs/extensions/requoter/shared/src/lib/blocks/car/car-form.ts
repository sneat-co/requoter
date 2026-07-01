import { IOnboardCar } from '@sneat/extension-requoter-contract';

export interface CarValidation {
	readonly isValid: boolean;
	readonly errors: readonly string[];
}

/**
 * A car is identifiable by either a free-text name OR a make+model pair, and its
 * year (if given) must be plausible. Pure so it is trivially unit-tested and
 * reused by both the block component and any wizard step guard.
 */
export function validateCar(car: IOnboardCar): CarValidation {
	const errors: string[] = [];
	const hasName = !!car.name?.trim();
	const hasMakeModel = !!car.make?.trim() && !!car.model?.trim();
	if (!hasName && !hasMakeModel) {
		errors.push('Enter the car name, or its make and model.');
	}
	if (car.year != null && (car.year < 1900 || car.year > 2100)) {
		errors.push('Enter a valid year between 1900 and 2100.');
	}
	if (car.annualMileage != null && car.annualMileage < 0) {
		errors.push('Annual mileage cannot be negative.');
	}
	return { isValid: errors.length === 0, errors };
}

/**
 * Trim strings, drop empty optionals, and derive a display name from make+model
 * when the user left the name blank — so the IOnboardCar sent to the backend is
 * clean and always carries a non-empty name.
 */
export function normalizeCar(car: IOnboardCar): IOnboardCar {
	const clean = (s?: string): string | undefined => {
		const t = s?.trim();
		return t ? t : undefined;
	};
	const make = clean(car.make);
	const model = clean(car.model);
	const name = car.name?.trim() || [make, model].filter(Boolean).join(' ');
	return {
		...car,
		name,
		make,
		model,
		reg: clean(car.reg),
		classOfUse: clean(car.classOfUse),
	};
}
