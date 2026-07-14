# ReQuoter

ReQuoter — one reusable, privacy-first profile to request fresh insurance quotes
from many providers with almost no re-typing. A **Sneat frontend extension** (Nx
workspace, Angular + Ionic) on the standard Sneat app shell (auth, spaces, UI),
hosted at [requoter.app](https://requoter.app). ReQuoter is the **car-insurance
vertical of [Formius](https://github.com/sneat-co/formius)**.

It is the frontend counterpart to [`sneat-mod-template`](https://github.com/sneat-co/sneat-mod-template)
(which scaffolds the Go module/backend).

## Dependencies

ReQuoter is built on top of **Formius**, and through it on the Sneat platform,
user-owned storage, and the DALgo data layer:

- **[Formius](https://github.com/sneat-co/formius)** — the reusable
  personal-profile layer; ReQuoter requests a *consented view* of the user's
  profile (drivers, vehicle, address) instead of re-collecting it.
  - **Sneat.co platform** — auth/identity, spaces (`spaceus`), and the canonical
    modules (`contactus`, `Assetus`) the profile composes over.
  - **OpenVaultDB** (with **InGitDB** underneath) — the optional user-owned
    storage host: a space's data can live in the user's own vault (a Git repo via
    InGitDB) instead of Sneat cloud.
  - **DALgo** — the data-abstraction layer every module persists through; the
    seam that lets one data model target Sneat cloud or OpenVaultDB without a
    reshape.

## Stack

- **Nx** workspace (`@nx/angular` 22)
- **Angular 21** + **Ionic 8**
- **Firebase** auth via the shared Sneat platform packages (`@sneat/app`,
  `@sneat/auth-ui`, …)
- **Vitest** unit tests, **Playwright** e2e

## Layout

```
apps/
  requoter-app/        # the Ionic app (composition root)
  requoter-app-e2e/    # Playwright e2e
libs/extensions/requoter/
  runtime/             # @sneat/extension-requoter            — private service implementations
  ui/                  # @sneat/extension-requoter-ui         — private pages/components
```

The public contract is published independently from
[`ext-requoter`](https://github.com/sneat-co/ext-requoter) as
`@sneat/extension-requoter-contract`. App projects are composition roots: they
consume that contract plus this repository's private runtime and UI layers.

## Create a new extension

Clone this template into your target repo, then run the rename script with your
extension id (a single lowercase token):

```sh
./customize.sh gameboard
pnpm install                       # reconcile the renamed workspace packages
pnpm exec nx build gameboard-app   # verify
```

`customize.sh` renames `template → <id>` across the workspace (app, libs,
package names, symbols, selectors, `appId`/title) **without** corrupting Angular
keywords like `templateUrl`, inline `template:`, or `<ng-template>`. It removes
itself when done.

## Develop

```sh
pnpm install
pnpm exec nx serve requoter-app          # dev server
pnpm exec nx build requoter-app          # production build -> dist/apps/requoter-app/browser
pnpm exec nx run-many -t lint test build
```

## Mock insurer sites (test fixtures)

Offline, self-contained stand-ins for insurer car-insurance forms, used to
develop and test the autofill extension without touching a real insurer site
(the real ones are bot-walled / SPA-only, so these are representative
approximations, not scrapes). See
[`fixtures/mock-insurers/README.md`](fixtures/mock-insurers/README.md) for the
fidelity caveat and rationale.

- [`fixtures/mock-insurers/index.html`](fixtures/mock-insurers/index.html) — launcher
- [`fixtures/mock-insurers/axa/your-details.html`](fixtures/mock-insurers/axa/your-details.html)
  — conventional form (clean `name`/`id`/`label`/`autocomplete`); the easy-to-map case
- [`fixtures/mock-insurers/theaa/my-info.html`](fixtures/mock-insurers/theaa/my-info.html)
  — multi-step journey, async render, **controlled** inputs (`mat-input-*`, no `name`);
  the hard case (a naive `input.value=` is reverted unless real events are dispatched)

They have no external dependencies, so you can open them straight from the
filesystem (`file://…/index.html`) — no server needed. To preview over HTTP
instead (the same origin model the extension uses):

```sh
python3 -m http.server 4599 --directory fixtures/mock-insurers
# → http://localhost:4599/
```

Synthetic data only; the forms intercept submit and never send anything.

## Notes

- The app's `appId` is cast `as SneatApp` because the placeholder id isn't in
  `@sneat/core`'s `SneatApp` union. Once your id is registered (or `SneatApp`
  accepts any string), the cast can be dropped.
- Dependency updates are managed by Renovate via `.github/renovate.json`
  (`extends: github>sneat-co/sneat-renovate-nx`).

## Standards

This is a **Sneat extension** — build it against the shared platform standards:

- **[Sneat extension standards](https://github.com/sneat-co/sneat-libs/blob/main/docs/extension-standards/README.md)** — backend wiring, frontend apps, and UX conventions.
- **[Frontend UX standards](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/README.md)** — cards, buttons, lists, page layout, forms, modals, and loading/empty/error states.
- **[Screen flows & the UI component checklist](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/flows.md)** — read **before** building any form, page, or wizard: it covers how screens connect (entry → action → exit) so they don't end up orphaned.
