import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import {
  ActionSheetController,
  ToastController,
} from '@ionic/angular/standalone';
import { SneatUserService } from '@sneat/auth-core';
import { clearCurrentSpace } from '@sneat/core';
import { BehaviorSubject } from 'rxjs';
import { RequoterQuotesPageComponent } from './requoter-quotes-page.component';

// Verifies the "Create a new quote" wiring: the button resolves a space and
// launches the space-scoped onboarding route, or falls back to a toast when the
// user has no space. The pure decision logic is covered in
// resolve-quote-target.spec; here we check the component delegates to Router /
// ToastController correctly. The component is constructed directly (not
// rendered) so the Ionic split-pane/matchMedia jsdom noise never fires.
describe('RequoterQuotesPageComponent.createQuote', () => {
  const present = vi.fn();
  const toastCreate = vi.fn().mockResolvedValue({ present });
  const sheetCreate = vi.fn().mockResolvedValue({ present });
  const navigate = vi.fn().mockResolvedValue(true);

  function setup(spaces: Record<string, unknown>): RequoterQuotesPageComponent {
    clearCurrentSpace(); // no persisted current space in these cases
    const userState$ = new BehaviorSubject<unknown>({
      status: 'authenticated',
      record: { title: 'Test User', spaces },
    });
    TestBed.configureTestingModule({
      providers: [
        RequoterQuotesPageComponent,
        { provide: SneatUserService, useValue: { userState: userState$ } },
        { provide: Router, useValue: { navigate } },
        { provide: ToastController, useValue: { create: toastCreate } },
        { provide: ActionSheetController, useValue: { create: sheetCreate } },
      ],
    });
    return TestBed.inject(RequoterQuotesPageComponent);
  }

  beforeEach(() => vi.clearAllMocks());

  it('navigates straight to the space onboarding when the user has one space', async () => {
    const cmp = setup({
      s2: { title: 'Personal', type: 'private', roles: ['creator'] },
    });
    await cmp.createQuote();
    expect(navigate).toHaveBeenCalledWith([
      '/space',
      'private',
      's2',
      'onboarding',
    ]);
    expect(toastCreate).not.toHaveBeenCalled();
    expect(sheetCreate).not.toHaveBeenCalled();
  });

  it('presents a space picker when the user has several spaces', async () => {
    const cmp = setup({
      s1: { title: 'Family', type: 'family', roles: ['creator'] },
      s2: { title: 'Personal', type: 'private', roles: ['creator'] },
    });
    await cmp.createQuote();
    expect(sheetCreate).toHaveBeenCalledTimes(1);
    expect(present).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('toasts and does not navigate when the user has no space', async () => {
    const cmp = setup({});
    await cmp.createQuote();
    expect(toastCreate).toHaveBeenCalledTimes(1);
    expect(present).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
