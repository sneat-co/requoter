import { Observable, firstValueFrom } from 'rxjs';
import {
  IOnboardRequest,
  IOnboardResponse,
} from '@sneat/extension-requoter-contract';
import { buildProfileViewFromOnboard, IOnboardingNavState } from './build-profile-view';

/** The single capability the submit path needs — implemented by the internal
 * `REQUOTER_ONBOARD_SERVICE`. Kept structural so the orchestrator is unit-tested
 * with a fake and the shared lib imports only the contract, never the impl. */
export interface IOnboardSubmitter {
  onboard(request: IOnboardRequest): Observable<IOnboardResponse>;
}

export interface IRedirectOptions {
  readonly replaceUrl: boolean;
  /** Router navigation state — the freshly-built profile view for the details
   * page to render immediately (see {@link IOnboardingNavState}). */
  readonly state?: IOnboardingNavState;
}

export type Redirect = (
  path: string,
  opts: IRedirectOptions,
) => Promise<unknown> | unknown;

export type OnboardOutcome =
  | {
      readonly status: 'created';
      readonly profileID: string;
      readonly response: IOnboardResponse;
    }
  | { readonly status: 'error'; readonly error: unknown };

/** Path — relative to the current space — of a created profile's details page. */
export function profileDetailsPath(profileID: string): string {
  return `profile/${profileID}`;
}

/**
 * Submit the assembled onboarding request exactly once and decide the next step:
 *
 * - on success → redirect to the new profile's details page with `replaceUrl`
 *   (never leaving the user on the form) and report `created`;
 * - on failure → do NOT navigate, so the caller keeps every entered value, and
 *   report `error` for the page to surface.
 *
 * `firstValueFrom` subscribes to `onboard(...)` a single time, guaranteeing the
 * one-POST contract. Pure (no Angular deps) so all three onboarding-wizard-flow
 * submit ACs are unit-tested without the page's DI graph.
 */
export async function submitOnboarding(
  service: IOnboardSubmitter,
  request: IOnboardRequest,
  redirect: Redirect,
): Promise<OnboardOutcome> {
  try {
    const response = await firstValueFrom(service.onboard(request));
    const profileID = response.profileID ?? '';
    await redirect(profileDetailsPath(profileID), {
      replaceUrl: true,
      state: { profileView: buildProfileViewFromOnboard(request, response) },
    });
    return { status: 'created', profileID, response };
  } catch (error) {
    return { status: 'error', error };
  }
}
