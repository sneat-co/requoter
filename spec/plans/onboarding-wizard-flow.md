---
format: https://specscore.md/plan-specification
status: Approved
---
# Plan: Onboarding (single-form MVP)

**Status:** Approved
**Source Feature:** onboarding-wizard-flow
**Date:** 2026-06-30
**Owner:** alex
**Supersedes:** —

## Summary

Implements the **simplified single-form** MVP onboarding over the
[[profile-data-model]] schema. One page (`@sneat/extension-requoter-shared`)
presents Car, Drivers, Address and Cover sections — composing the implemented
[[driver-block]] list and [[assetus-car-integration]] selection — and submits once
to the [[requoter-backend]] onboard endpoint (`POST /v0/requoter/onboard`), then
redirects to the profile details page. The submit service lives in
`@sneat/extension-requoter-internal`; the form is packaged host-agnostically so it
runs both standalone and embedded in `sneat-apps`. The stepped wizard
(autosave/resume) is out of MVP scope.

## Approach

Build bottom-up and keep the surface small (single form, single submit). Task 1
lands the one-page form composing the section components. Task 2 adds the submit
service that makes exactly one onboard call and returns the `profileId`. Tasks 3-4
layer submit-failure handling (keep input, no redirect) and the success redirect.
Task 5 packages the form host-agnostically and registers it in the standalone app,
with the `sneat-apps` mount as a tracked cross-repo follow-up. Each task is TDD:
a failing colocated `*.spec.ts` first, then minimal implementation to green, then
commit. Run a lib's tests with `pnpm exec nx test ext-requoter-<shared|internal>`.

## Tasks

### Task 1: Single-page onboarding form

**Verifies:** onboarding-wizard-flow#ac:single-form-shows-all-sections
**Depends-On:** —
**Status:** planning

Create `libs/extensions/requoter/shared/src/lib/pages/onboarding/onboarding-form.page.ts`
(+`.html`) presenting **Car**, **Drivers**, **Address** and **Cover** sections on a
single page (composing the `driver-block` list and `assetus-car-integration`
selection), bound to a `profile-data-model` draft, with no wizard steps or
back/next. TDD: `onboarding-form.page.spec.ts` asserts all four sections render on
one page with no step navigation; implement minimally to green, then commit.

### Task 2: Submit to the onboard endpoint

**Verifies:** onboarding-wizard-flow#ac:single-submit-creates-profile
**Depends-On:** 1
**Status:** planning

Add `OnboardingSubmitService` in
`libs/extensions/requoter/internal/src/lib/services/onboarding-submit.service.ts`
that assembles the onboarding request and POSTs it **once** to
`/v0/requoter/onboard`, returning the created `profileId` plus record references;
wire the form's submit to call it exactly once. TDD:
`onboarding-submit.service.spec.ts` asserts a single POST is made and the result
carries `profileId`; implement minimally to green, then commit.

### Task 3: Submit failure keeps input

**Verifies:** onboarding-wizard-flow#ac:submit-failure-keeps-input
**Depends-On:** 2
**Status:** planning

Handle a rejected submit in `onboarding-form.page.ts`: surface the error
(Ionic toast/inline action) and keep the form values intact without redirecting.
TDD: extend `onboarding-form.page.spec.ts` with a case where the submit call
rejects, asserting the error is shown, values remain, and no navigation occurs;
implement minimally to green, then commit.

### Task 4: Completion redirect to profile details

**Verifies:** onboarding-wizard-flow#ac:completion-redirects-to-profile-details
**Depends-On:** 2
**Status:** planning

On a successful submit, navigate to the profile details page using the returned
`profileId` with `replaceUrl`, never leaving the user on the form, wired in
`onboarding-form.page.ts`. TDD: extend `onboarding-form.page.spec.ts` asserting a
successful submit triggers navigation to the details route for the returned
`profileId` with `replaceUrl: true`; implement minimally to green, then commit.

### Task 5: Host-agnostic packaging + dual-host registration

**Verifies:** onboarding-wizard-flow#ac:form-runs-in-both-hosts
**Depends-On:** 1, 4
**Status:** planning

Expose the form host-agnostically from `@sneat/extension-requoter-shared`:
`requoterOnboardingRoutes` + `provideRequoterOnboarding()` taking auth, Space
context, and navigation from the shared Sneat platform — with no import from the
standalone `requoter-app` shell. Register the route in `apps/requoter-app`. TDD:
a spec asserting the form route/component resolves from the shared lib using
platform-provided auth/Space (no standalone-only dependency), then implement to
green. Cross-repo follow-up (tracked, not a code change in this repo): `sneat-apps`
consumes the same export to mount the identical form — add `...requoterOnboardingRoutes`
to `libs/space/pages/src/lib/space/space-routing.module.ts`, `...provideRequoterOnboarding()`
to `apps/sneat-app/src/main.ts`, and pin the packages in `pnpm-workspace.yaml`; if
that repo is not in the working set, leave a `**Notes:**` pointer rather than
blocking this task.

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/plan-specification*
