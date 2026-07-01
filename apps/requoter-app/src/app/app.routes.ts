import { Route } from '@angular/router';
import { AuthGuard } from '@angular/fire/auth-guard';
import { redirectToLoginIfNotSignedIn } from '@sneat/auth-core';

export const appRoutes: Route[] = [
  {
    // The signed-in home is the quotes dashboard: `/` redirects to /my/quotes.
    path: '',
    pathMatch: 'full',
    redirectTo: 'my/quotes',
  },
  {
    // Space-scoped routes host the template pages, mirroring sneat-app's
    // space/:spaceType/:spaceID mount point.
    path: 'space/:spaceType/:spaceID',
    loadChildren: () =>
      import('./space/requoter-space.routes').then((m) => m.templateSpaceRoutes),
  },
  {
    // sneat-auth-menu-item navigates here on sign-out; mirror sneat-app and
    // redirect to the login page (where the sign-in form is shown).
    path: 'signed-out',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    // Personal area, guarded. The side menu's sneat-auth-menu-item "signed in as"
    // row links to /my, which lands on the quotes dashboard; the user profile
    // (linked auth accounts, country) moves to /my/profile.
    path: 'my',
    canActivate: [AuthGuard],
    data: { authGuardPipe: () => redirectToLoginIfNotSignedIn },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'quotes' },
      {
        path: 'quotes',
        data: { title: 'My quotes' },
        loadComponent: () =>
          import('./my/quotes/requoter-quotes-page.component').then(
            (m) => m.RequoterQuotesPageComponent,
          ),
      },
      {
        path: 'profile',
        data: { title: 'My profile' },
        loadComponent: () =>
          import('./my/my-profile-page.component').then(
            (m) => m.MyProfilePageComponent,
          ),
      },
    ],
  },
];
