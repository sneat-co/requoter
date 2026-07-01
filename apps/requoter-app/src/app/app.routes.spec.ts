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
    expect(typeof my?.data?.['authGuardPipe']).toBe('function');
    // /my and /my/ redirect to /my/quotes.
    const myDefault = my?.children?.find((r) => r.path === '');
    expect(myDefault?.pathMatch).toBe('full');
    expect(myDefault?.redirectTo).toBe('quotes');
  });

  it('serves the quotes dashboard and profile under /my', () => {
    const my = appRoutes.find((r) => r.path === 'my');
    const quotes = my?.children?.find((r) => r.path === 'quotes');
    const profile = my?.children?.find((r) => r.path === 'profile');
    expect(typeof quotes?.loadComponent).toBe('function');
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
