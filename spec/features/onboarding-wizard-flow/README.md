---
format: https://specscore.md/feature-specification
status: Approved
---

# Feature: Onboarding wizard flow

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=request-change) |
**Status:** Approved
**Source Ideas:** profile-onboarding-wizard

## Summary

Stepped Car->Drivers->Address->review flow with per-step autosave, resume, and a completion redirect to the profile details page.

## Problem

A car-quote-ready profile is a lot of data. Asked for all at once it gets
abandoned; collected without saving it gets lost. The wizard must make the work
feel small — short steps, progress that survives leaving — and end by handing the
user to a real destination, not a dead end. It orchestrates the Car
([[assetus-car-integration]]) and Drivers ([[driver-block]]) steps over the
[[profile-data-model]] schema.

## Behavior

This feature builds a NEW stepped wizard because no reusable multi-step wizard
exists in the Sneat ecosystem: the `@sneat/wizard` lib is only a
`RadioGroupToSelectComponent` (a form control), and the closest step-engine
precedent, contactus `PersonWizardComponent`, is progressive-disclosure,
domain-coupled, and has no per-step autosave/resume (which this feature
requires). It will borrow PersonWizard's step-engine mechanics (formOrder +
filter/skip + openNext + per-step value detection) and reuse
`RadioGroupToSelectComponent` as a step input.

### Stepped flow

#### REQ: step-order

The wizard runs steps in order **Car → Drivers → Address → Review**, car-first
for activation. Each step is independently navigable (back/next), and the Review
step summarises the whole profile before completion. The user can always move
back without losing entered data.

### Autosave per step

#### REQ: autosave

Completing or leaving a step persists that step's data to the backend
immediately, against the [[profile-data-model]] schema, without waiting for the
final step. A network failure on autosave surfaces a non-blocking retry and does
not lose the in-step input.

### Resume

#### REQ: resume

Returning to the wizard after leaving resumes at the furthest incomplete step
with all previously-saved data restored, on any device signed into the Space.

### Completion redirect

#### REQ: completion-redirect

On finishing the Review step, the wizard persists the profile and **redirects to
the profile details page** using the returned id with `replaceUrl` (per Sneat UX
standards) — never leaving the user on the final wizard step.

### Dual-host availability

#### REQ: dual-host-availability

The wizard MUST be packaged as a **host-agnostic surface** in
`@sneat/extension-requoter-shared` (its components, routes, and a provider,
following the Sneat extension pattern) so the **same** wizard runs both in the
standalone `requoter-app` **and embedded in the main Sneat app (`sneat-apps`)**.
It MUST NOT depend on anything specific to the standalone app shell: auth, the
active Space context, and navigation are taken from the shared Sneat platform
packages so either host can mount the wizard by importing the shared lib and
registering its routes/provider. Adding the wizard to a host MUST NOT require
forking or copying its components.

## Acceptance Criteria

### AC: steps-run-car-first-and-are-reversible (verifies REQ:step-order)

Scenario: navigate the flow
Given a new user starts the wizard
When they proceed through it
Then the first step is Car, the order is Car → Drivers → Address → Review, and moving back to a prior step preserves its entered data.

### AC: each-step-autosaves (verifies REQ:autosave)

Scenario: progress persists per step
Given the user completes the Car step and then closes the app
When they reopen the wizard
Then the Car data they entered is still present without having finished the wizard.

### AC: resume-lands-on-the-furthest-incomplete-step (verifies REQ:resume)

Scenario: resume after leaving
Given a user who completed Car and Drivers but not Address
When they return to the wizard
Then it opens at the Address step with Car and Drivers data restored.

### AC: autosave-failure-does-not-lose-input (verifies REQ:autosave)

Scenario: offline during a step
Given the backend is unreachable when a step autosaves
When the save fails
Then the user sees a non-blocking retry and the entered values remain in the form.

### AC: completion-redirects-to-profile-details (verifies REQ:completion-redirect)

Scenario: finish the wizard
Given the user completes the Review step
When the profile is saved
Then they are redirected to the new profile's details page using the returned id with `replaceUrl`, not left on the wizard.

### AC: wizard-runs-in-both-hosts (verifies REQ:dual-host-availability)

Scenario: same wizard, two hosts
Given the onboarding wizard packaged in `@sneat/extension-requoter-shared`
When it is mounted in the standalone `requoter-app` and, separately, in the main `sneat-apps` app
Then it renders and completes the identical Car → Drivers → Address → Review flow in both, sourcing auth, Space context, and navigation from the shared platform, with no standalone-app-only dependency and no forked copy of its components.

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/feature-specification*
