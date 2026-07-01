import { inject, Injectable } from '@angular/core';
import { SneatApiService } from '@sneat/api';
import {
	IOnboardRequest,
	IOnboardResponse,
	IRequoterOnboardService,
} from '@sneat/extension-requoter-contract';
import { Observable } from 'rxjs';

/** Calls the ReQuoter backend onboarding endpoint (POST /v0/requoter/onboard). */
@Injectable()
export class RequoterOnboardService implements IRequoterOnboardService {
	private readonly sneatApiService = inject(SneatApiService);

	onboard(request: IOnboardRequest): Observable<IOnboardResponse> {
		return this.sneatApiService.post<IOnboardResponse>(
			'requoter/onboard',
			request,
		);
	}
}
