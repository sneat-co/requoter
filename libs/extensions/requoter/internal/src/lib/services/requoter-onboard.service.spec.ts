import { TestBed } from '@angular/core/testing';
import { SneatApiService } from '@sneat/api';
import {
	IOnboardRequest,
	IOnboardResponse,
} from '@sneat/extension-requoter-contract';
import { of } from 'rxjs';
import { RequoterOnboardService } from './requoter-onboard.service';

describe('RequoterOnboardService', () => {
	function setup(response: IOnboardResponse) {
		const post = vi.fn().mockReturnValue(of(response));
		TestBed.configureTestingModule({
			providers: [
				RequoterOnboardService,
				{ provide: SneatApiService, useValue: { post } },
			],
		});
		return { service: TestBed.inject(RequoterOnboardService), post };
	}

	const request: IOnboardRequest = {
		spaceID: 'space1',
		car: { name: 'Family car', make: 'Toyota', model: 'Corolla' },
		drivers: [{ firstName: 'Jane', lastName: 'Doe', isPrimary: true }],
		insurance: { insurer: 'AXA', renewalDate: '2027-01-15' },
	};

	it('POSTs the onboarding request to the requoter/onboard endpoint', () => {
		const { service, post } = setup({ profileID: 'p1' });
		service.onboard(request).subscribe();
		expect(post).toHaveBeenCalledWith('requoter/onboard', request);
	});

	it('passes the backend response through to the caller', () => {
		const response: IOnboardResponse = {
			assetID: 'car1',
			contactIDs: ['c1'],
			insuranceDocID: 'doc1',
			happeningID: 'h1',
			profileID: 'p1',
		};
		const { service } = setup(response);
		let received: IOnboardResponse | undefined;
		service.onboard(request).subscribe((r) => (received = r));
		expect(received).toEqual(response);
	});
});
