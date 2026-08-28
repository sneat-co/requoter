import { sneatAuthGuard } from '@sneat/auth-core';
import { appRoutes } from './app.routes';

describe('appRoutes', () => {
  it('redirects the root path to the quotes dashboard', () => {
    const root = appRoutes.find((r) => r.path === '');
    expect(root?.pathMatch).toBe('full');
    expect(root?.redirectTo).toBe('my/quotes');
  });

  it('guards the /my area and defaults it to the quotes dashboard', () => {
    const my = appRoutes.find((r) => r.path === 'my');
    expect(my).toBeDefined();
    // The guard lives on the /my parent, protecting all its children.
    expect(my?.canActivate?.length).toBeGreaterThan(0);
    expect(my?.canActivate).toEqual([sneatAuthGuard]);
    // /my and /my/ redirect to /my/quotes.
    const myDefault = my?.children?.find((r) => r.path === '');
    expect(myDefault?.pathMatch).toBe('full');
    expect(myDefault?.redirectTo).toBe('quotes');
  });

  it('redirects /my/quotes into a space via the space-home guard, with a fallback', () => {
    const my = appRoutes.find((r) => r.path === 'my');
    const quotes = my?.children?.find((r) => r.path === 'quotes');
    // Quotes belong to a space: /my/quotes is guarded by spaceHomeRedirectGuard,
    // which redirects into the active-or-family space's requoter page. The
    // loadComponent is only the fallback (spaces list) for users with no space.
    expect(quotes?.canActivate?.length).toBeGreaterThan(0);
    expect(typeof quotes?.loadComponent).toBe('function');
  });

  it('serves the profile page under /my', () => {
    const my = appRoutes.find((r) => r.path === 'my');
    const profile = my?.children?.find((r) => r.path === 'profile');
    expect(typeof profile?.loadComponent).toBe('function');
  });

  it('mounts the space-scoped routes lazily', () => {
    const space = appRoutes.find(
      (r) => r.path === 'space/:spaceType/:spaceID',
    );
    expect(space).toBeDefined();
    expect(typeof space?.loadChildren).toBe('function');
  });
});
