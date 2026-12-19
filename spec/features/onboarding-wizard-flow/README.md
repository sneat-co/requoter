---
format: https://specscore.org/feature-specification
status: Approved
---

# Feature: Onboarding (single-form MVP)

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/onboarding-wizard-flow?op=request-change) |
**Status:** Approved
**Source Ideas:** profile-onboarding-wizard

## Summary

Simplified **single-form** onboarding for the MVP: one page collecting Car,
Drivers, Address, and Cover, submitted in a single call to the requoter-backend
onboard endpoint to create the quote-ready profile, then redirecting to the
profile details page. Runs both standalone and embedded in the main Sneat app.
The stepped Car→Drivers→Address→Review wizard (per-step autosave + resume) is
**deferred** as a post-MVP enhancement.

## Problem

A car-quote-ready profile is a lot of data, but the MVP needs to ship the
end-to-end flow fast and keep it easy to test. A full stepped wizard (per-step
autosave, resume-at-furthest-incomplete, cross-device state) is valuable but
heavy. For the MVP we collect everything on **one form** and persist it in a
**single submit**, trading progressive-save convenience for a much smaller,
fully-testable surface. The form orchestrates the Car
([[assetus-car-integration]]) and Drivers ([[driver-block]]) sections over the
[[profile-data-model]] schema and hands off to [[requoter-backend]] on submit.

## Behavior

The MVP onboarding is a **single form**, not a multi-step wizard: all sections
live on one page and are submitted together. There is no step engine, no back/next
navigation, and no per-step persistence — which is exactly why the MVP scope is
small and easy to e2e. (The richer stepped wizard is recorded as a future
enhancement, not built here.)

### Single-form layout

#### REQ: single-form-layout

The MVP onboarding MUST present **one form** containing all sections — **Car**,
**Drivers**, **Address**, and **Cover** — on a single page. The Drivers section
composes the [[driver-block]] list (add/remove, primary, non-driving proposer) and
the Car section composes [[assetus-car-integration]] selection; both write into the
[[profile-data-model]] shape. There are no separate wizard steps and no back/next
navigation.

### Single submit

#### REQ: single-submit-onboard

Submitting the form once MUST create everything in a **single call** to the
requoter-backend onboard endpoint (`POST /v0/requoter/onboard`), which orchestrates
the canonical-module facades and the profile store. Nothing is persisted before
submit. If submit fails (validation or backend error), the form MUST surface the
error without losing the user's entered input.

### Completion redirect

#### REQ: completion-redirect

On a successful submit, the form MUST **redirect to the profile details page**
using the returned `profileId` with `replaceUrl` (per Sneat UX standards) — never
leaving the user on the submitted form.

### Dual-host availability

#### REQ: dual-host-availability

The onboarding form MUST be packaged as a **host-agnostic surface** in
`@sneat/extension-requoter-shared` (its component, route, and a provider, following
the Sneat extension pattern) so the **same** form runs both in the standalone
`requoter-app` **and embedded in the main Sneat app (`sneat-apps`)**. It MUST NOT
depend on anything specific to the standalone app shell: auth, the active Space
context, and navigation are taken from the shared Sneat platform packages so either
host can mount it by importing the shared lib and registering its route/provider.
Adding the form to a host MUST NOT require forking or copying its component.

## Acceptance Criteria

### AC: single-form-shows-all-sections (verifies REQ:single-form-layout)

Scenario: one page collects everything
Given a user starting onboarding
When the form renders
Then the Car, Drivers, Address, and Cover sections are all present on a single page with no separate wizard steps or back/next navigation.

### AC: single-submit-creates-profile (verifies REQ:single-submit-onboard)

Scenario: one submit creates the profile
Given a completed onboarding form
When the user submits it
Then exactly one call is made to `POST /v0/requoter/onboard` and, on success, the car, drivers/family, insurance happening, and the requoter profile are created.

### AC: submit-failure-keeps-input (verifies REQ:single-submit-onboard)

Scenario: backend rejects the submit
Given the onboarding form is submitted and the backend call fails
When the failure returns
Then the user sees the error and the entered values remain in the form (nothing is lost and the user is not redirected).

### AC: completion-redirects-to-profile-details (verifies REQ:completion-redirect)

Scenario: finish onboarding
Given the user submits a valid form
When the profile is created
Then they are redirected to the new profile's details page using the returned `profileId` with `replaceUrl`, not left on the form.

### AC: form-runs-in-both-hosts (verifies REQ:dual-host-availability)

Scenario: same form, two hosts
Given the onboarding form packaged in `@sneat/extension-requoter-shared`
When it is mounted in the standalone `requoter-app` and, separately, in the main `sneat-apps` app
Then it renders and submits the identical single-form flow in both, sourcing auth, Space context, and navigation from the shared platform, with no standalone-app-only dependency and no forked copy of its component.

## Open Questions

None at this time.

## Future enhancement (deferred, not in MVP)

The stepped **Car→Drivers→Address→Review wizard** with per-step autosave,
resume-at-furthest-incomplete, and cross-device draft state is a recognised
follow-up. The reuse research stands: there is no reusable multi-step wizard in the
Sneat ecosystem (`@sneat/wizard` is only `RadioGroupToSelectComponent`; contactus
`PersonWizardComponent` is progressive-disclosure, domain-coupled, no
autosave/resume), so the wizard — when built — would borrow PersonWizard's
step-engine mechanics. It is intentionally **out of MVP scope** in favour of the
single form above.

---
*This document follows the https://specscore.org/feature-specification*
