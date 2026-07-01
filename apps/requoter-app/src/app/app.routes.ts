import { Route } from '@angular/router';
import { AuthGuard } from '@angular/fire/auth-guard';
import { redirectToLoginIfNotSignedIn } from '@sneat/auth-core';
import { spaceHomeRedirectGuard } from '@sneat/space-services';

export const appRoutes: Route[] = [
  {
    // The signed-in home redirects to /my/quotes, which in turn redirects into
    // the user's active-or-family space's requoter main page (see below).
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
        // Quotes belong to a space. `/my/quotes` is a space-less entry that the
        // shared spaceHomeRedirectGuard sends to the user's active-or-family
        // space's requoter main page (/space/:type/:id/requoter). If the user has
        // no family space yet, the guard falls through and the home page (spaces
        // list) renders so they can create/pick one.
        path: 'quotes',
        canActivate: [spaceHomeRedirectGuard('requoter')],
        data: { title: 'My quotes' },
        loadComponent: () =>
          import('./home/requoter-home-page.component').then(
            (m) => m.RequoterHomePageComponent,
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
