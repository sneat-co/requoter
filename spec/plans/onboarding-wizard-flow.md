---
format: https://specscore.md/plan-specification
status: Approved
---
# Plan: onboarding wizard flow

**Status:** Approved
**Source Feature:** onboarding-wizard-flow
**Date:** 2026-06-30
**Owner:** alex
**Supersedes:** —

## Summary

Build a NEW stepped onboarding wizard (Car → Drivers → Address → Review) over the
[[profile-data-model]] schema. Service logic (step-engine state machine + per-step
autosave persistence) lives in `@sneat/extension-requoter-internal`; the wizard
shell page and step components live in `@sneat/extension-requoter-shared`; consumed
DTOs/types (`IProfileDbo`, `IDriver`, `IProposer`, `IAddress`, `IVehicleRef`,
`resolveDriverAddress`, `resolveProposerName`, `validateProfile`) come from
`@sneat/extension-requoter-contract` under `src/dto/profile/`. The engine borrows
contactus `PersonWizardComponent` mechanics (formOrder + filter/skip + openNext +
per-step value detection) and reuses `@sneat/wizard` `RadioGroupToSelectComponent`
as a step input. Completion persists the profile and redirects to profile details
with the returned id and `replaceUrl`.

## Approach

Build bottom-up so UI rests on tested service logic. Task 1 lands the per-step
autosave persistence service (writes profile-data-model, returns id). Task 2 lands
the step-engine state machine (fixed order, openNext, per-step value detection,
furthest-incomplete resolution for resume) — pure logic, fully unit-testable. Task 3
assembles the wizard shell page + step components in shared, wiring engine to
autosave-on-leave and reusing `RadioGroupToSelectComponent`. Task 4 adds autosave
failure handling (non-blocking retry, no input loss). Task 5 wires the Review-step
completion redirect. Every task is TDD: a failing colocated Vitest `*.spec.ts`
first, then minimal implementation to green, then commit — testing is the
definition of done. Run a lib's tests with
`pnpm exec nx test ext-requoter-<contract|internal|shared>`.

## Tasks

### Task 1: Per-step autosave persistence service

**Verifies:** onboarding-wizard-flow#ac:each-step-autosaves
**Depends-On:** —
**Status:** planning

Add `OnboardingAutosaveService` in
`libs/extensions/requoter/internal/src/lib/services/onboarding-autosave.service.ts`
that persists a single step's partial data to the backend against the
`@sneat/extension-requoter-contract` profile-data-model (`IProfileDbo`) and returns
the profile id, without requiring the final step. TDD: write
`onboarding-autosave.service.spec.ts` asserting a completed Car step is persisted
and re-readable before the wizard finishes, make it pass with a minimal
implementation, then commit.

### Task 2: Step-engine state machine (order + resume resolution)

**Verifies:** onboarding-wizard-flow#ac:steps-run-car-first-and-are-reversible, onboarding-wizard-flow#ac:resume-lands-on-the-furthest-incomplete-step
**Depends-On:** —
**Status:** planning

Add `OnboardingWizardEngine` in
`libs/extensions/requoter/internal/src/lib/services/onboarding-wizard-engine.ts`
borrowing PersonWizard mechanics: a fixed `formOrder` of Car → Drivers → Address →
Review, `openNext`/back navigation that preserves prior-step values, per-step value
detection, and a `furthestIncompleteStep(profile)` resolver. TDD: write
`onboarding-wizard-engine.spec.ts` asserting Car is first, the order holds, back
navigation keeps data, and that a profile with Car+Drivers complete but Address
empty resolves to the Address step; implement minimally to green, then commit.

### Task 3: Wizard shell page and step components

**Verifies:** onboarding-wizard-flow#ac:steps-run-car-first-and-are-reversible, onboarding-wizard-flow#ac:each-step-autosaves
**Depends-On:** 1, 2
**Status:** planning

Add the Ionic wizard shell + step components under
`libs/extensions/requoter/shared/src/lib/pages/onboarding-wizard/`
(`onboarding-wizard.page.ts` plus `steps/car-step`, `drivers-step`,
`address-step`, `review-step`), driving `OnboardingWizardEngine`, calling
`OnboardingAutosaveService` on leaving each step, and reusing `@sneat/wizard`
`RadioGroupToSelectComponent` as a step input. TDD: write
`onboarding-wizard.page.spec.ts` asserting it opens on Car, advances in order, and
autosaves the active step on next/leave; implement minimally to green, then commit.

### Task 4: Autosave failure handling (retry, no input loss)

**Verifies:** onboarding-wizard-flow#ac:autosave-failure-does-not-lose-input
**Depends-On:** 3
**Status:** planning

Handle an autosave rejection in `onboarding-wizard.page.ts` by surfacing a
non-blocking retry affordance (Ionic toast/inline action) while keeping the
current step's form values intact and the user on the step. TDD: extend
`onboarding-wizard.page.spec.ts` with a case where the autosave call rejects,
asserting a retry is shown and the entered values remain in the form; implement
minimally to green, then commit.

### Task 5: Completion redirect to profile details

**Verifies:** onboarding-wizard-flow#ac:completion-redirects-to-profile-details
**Depends-On:** 3
**Status:** planning

On finishing the Review step, persist the profile via
`OnboardingAutosaveService` and navigate to the profile details page using the
returned id with `replaceUrl`, never leaving the user on the wizard step, wired in
`onboarding-wizard.page.ts`. TDD: extend `onboarding-wizard.page.spec.ts` asserting
that completing Review triggers navigation to the details route for the returned id
with `replaceUrl: true`; implement minimally to green, then commit.

### Task 6: Host-agnostic packaging + dual-host registration (standalone + sneat-apps)

**Verifies:** onboarding-wizard-flow#ac:wizard-runs-in-both-hosts
**Depends-On:** 3, 5
**Status:** planning

Expose the wizard as a host-agnostic surface from `@sneat/extension-requoter-shared`:
its lazy routes plus a `provideRequoterOnboarding()` (and a `requoterOnboardingRoutes`
export) that take auth, the active Space context, and navigation from the shared
Sneat platform packages — with **no** import from the standalone `requoter-app`
shell. Register the route in the standalone app
(`apps/requoter-app`) via that export. TDD: add a spec asserting the wizard
route/component resolves from the shared lib using platform-provided auth/Space (a
host-agnostic harness with no standalone-only dependency), then implement to green.
Cross-repo follow-up (tracked, not a code change in this repo): the main Sneat app
in `sneat-apps` consumes the same `@sneat/extension-requoter-shared` export to mount
the identical wizard — add the registration entry there and a build/smoke check; if
that repo is not present in the working set, leave a `**Notes:**` pointer and a
checklist item rather than blocking this task.

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/plan-specification*
