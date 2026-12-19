---
format: https://specscore.org/plan-specification
status: Implemented
---
# Plan: Onboarding (single-form MVP)

**Status:** Implemented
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
**Status:** complete

Create `libs/extensions/requoter/shared/src/lib/pages/onboarding/onboarding-form.page.ts`
presenting **Car**, **Drivers**, **Address** and **Cover** (current-insurance)
sections on a single page, with no wizard steps or back/next. TDD: implemented as
an inline-template `OnboardingFormPageComponent` extending `SpaceBaseComponent`,
reusing the relocated `requoter-car-block` for the Car section.

**Notes:** The Car/Drivers block components were first relocated
`internal → shared` (they import only contract tokens, so `shared` is their
correct tier and the form can compose them). The Drivers section captures new
drivers by name (matching the backend `OnboardDriver{firstName,lastName,isPrimary}`)
rather than the contact-picker `driver-block`, which is the create-new-space
reality of onboarding; the contact-linked `driver-block` remains the profile-edit
path. `assetus-car-integration` (rich vehicle picker) stays a follow-up — the MVP
uses the plain `IOnboardCar` form.

### Task 2: Submit to the onboard endpoint

**Verifies:** onboarding-wizard-flow#ac:single-submit-creates-profile
**Depends-On:** 1
**Status:** complete

Assemble the onboarding request and POST it **once** to `/v0/requoter/onboard`,
returning the created `profileID` plus record references. TDD via two pure,
unit-tested helpers: `build-onboard-request.ts` (`buildOnboardRequest`) maps the
Car/Drivers/Cover draft to `IOnboardRequest`; `submit-onboarding.ts`
(`submitOnboarding`) performs the single subscribe (`firstValueFrom`) and returns
the outcome. The form's submit calls them exactly once.

**Notes:** Reuses the existing `REQUOTER_ONBOARD_SERVICE` (contract token, impl
`RequoterOnboardService` in `-internal`, already bound by `provideRequoterInternal()`)
instead of adding a separate `OnboardingSubmitService` — the existing service
already makes the single onboard POST and returns `IOnboardResponse.profileID`, so
a second service would duplicate it. The shared form injects only the contract
token, never the impl.

### Task 3: Submit failure keeps input

**Verifies:** onboarding-wizard-flow#ac:submit-failure-keeps-input
**Depends-On:** 2
**Status:** complete

A rejected submit is handled in `submitOnboarding`: it does NOT navigate and
returns `{status:'error', error}`; the page sets an error note and leaves every
section signal untouched (values kept). TDD: `submit-onboarding.spec.ts` asserts
that on failure the redirect callback is never invoked and the error is returned.

### Task 4: Completion redirect to profile details

**Verifies:** onboarding-wizard-flow#ac:completion-redirects-to-profile-details
**Depends-On:** 2
**Status:** complete

On a successful submit, `submitOnboarding` navigates to `profile/<profileID>`
(`profileDetailsPath`) with `replaceUrl: true`, never leaving the user on the
form. TDD: `submit-onboarding.spec.ts` asserts the redirect callback is called
once with `('profile/p9', {replaceUrl:true})`.

**Notes:** The details page owner is `profile-autofill-review` (not yet built),
so a minimal real `ProfileDetailsPageComponent` (route `profile/:profileID`) is
included as the wired exit screen — it confirms creation and links back to lists,
so the flow never dead-ends on a 404. The rich autofilled view lands with
`profile-autofill-review`.

### Task 5: Host-agnostic packaging + dual-host registration

**Verifies:** onboarding-wizard-flow#ac:form-runs-in-both-hosts
**Depends-On:** 1, 4
**Status:** complete

The form is exposed host-agnostically from `@sneat/extension-requoter-shared` via
`requoterOnboardingRoutes` (spread into `templateRoutes`), mounted under the space
shell that provides `SpaceComponentBaseParams` (Space context, auth, navigation).
`requoter-app` already mounts `templateRoutes`, so onboarding resolves at
`space/:spaceType/:spaceID/onboarding` with no standalone-only dependency and no
forked component; entry is wired from the lists page ("Get a quote").

**Notes:** No separate `provideRequoterOnboarding()` was needed — the only DI the
form requires is `REQUOTER_ONBOARD_SERVICE`, already provided by
`provideRequoterInternal()` which both hosts call at bootstrap. Cross-repo
follow-up (tracked, `sneat-apps` not in the working set): consume the same
`requoterOnboardingRoutes` export in `sneat-apps` space routing to mount the
identical form.

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/plan-specification*
