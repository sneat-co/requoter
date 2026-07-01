import { Observable, of, throwError } from 'rxjs';
import {
  IOnboardRequest,
  IOnboardResponse,
} from '@sneat/extension-requoter-contract';
import {
  IOnboardSubmitter,
  profileDetailsPath,
  submitOnboarding,
} from './submit-onboarding';

const request: IOnboardRequest = {
  spaceID: 'space1',
  car: { name: 'Family car' },
  drivers: [{ firstName: 'Sam', lastName: 'Smith', isPrimary: true }],
  insurance: {},
};

class FakeService implements IOnboardSubmitter {
  subscribeCount = 0;
  constructor(private readonly result: () => Observable<IOnboardResponse>) {}
  onboard(): Observable<IOnboardResponse> {
    return new Observable<IOnboardResponse>((subscriber) => {
      this.subscribeCount++;
      this.result().subscribe(subscriber);
    });
  }
}

describe('profileDetailsPath', () => {
  it('builds the space-relative details path from the profile id', () => {
    expect(profileDetailsPath('p123')).toBe('profile/p123');
  });
});

describe('submitOnboarding', () => {
  it('POSTs exactly once (single subscribe) on success', async () => {
    const service = new FakeService(() => of({ profileID: 'p1' }));
    await submitOnboarding(service, request, () => undefined);
    expect(service.subscribeCount).toBe(1);
  });

  it('redirects to the profile details page with replaceUrl on success', async () => {
    const service = new FakeService(() => of({ profileID: 'p9' }));
    const calls: { path: string; replaceUrl: boolean }[] = [];
    const outcome = await submitOnboarding(service, request, (path, opts) => {
      calls.push({ path, replaceUrl: opts.replaceUrl });
    });
    expect(outcome.status).toBe('created');
    expect(calls).toEqual([{ path: 'profile/p9', replaceUrl: true }]);
  });

  it('does NOT redirect and reports error when the submit fails (input is kept)', async () => {
    const boom = new Error('backend down');
    const service = new FakeService(() => throwError(() => boom));
    let redirected = false;
    const outcome = await submitOnboarding(service, request, () => {
      redirected = true;
    });
    expect(redirected).toBe(false);
    expect(outcome.status).toBe('error');
    if (outcome.status === 'error') {
      expect(outcome.error).toBe(boom);
    }
  });

  it('subscribes only once even on failure', async () => {
    const service = new FakeService(() => throwError(() => new Error('x')));
    await submitOnboarding(service, request, () => undefined);
    expect(service.subscribeCount).toBe(1);
  });
});
