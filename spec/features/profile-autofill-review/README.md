---
format: https://specscore.org/feature-specification
status: Approved
---

# Feature: Profile autofill & review-and-submit

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-autofill-review?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-autofill-review?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-autofill-review?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-autofill-review?op=request-change) |
**Status:** Approved
**Source Ideas:** ai-form-autofill

## Summary

Fetch profile values, apply a mapping to the live DOM (framework-safe), and present a review-before-submit UX with a fill report.

## Problem

Once a form is mapped, the user's stored values must actually land in the right
fields — including framework-controlled inputs that ignore a naive
`input.value = x` — and the user must be able to trust and verify the result.
Because this is PII autofill, the user must see what was filled and submit the
form himself; we never auto-submit.

## Behavior

### Value retrieval

#### REQ: fetch-values-locally

The background service worker fetches the signed-in user's profile values from
the Profile API and hands the content script a `{selector → value}` set built
from the served mapping. Values exist only in the extension and the page; they
are never sent to the resolver or cache.

### Framework-safe fill

#### REQ: apply-mapping

The mapping applier writes each value to its field and dispatches the
`input`/`change`/`blur` events needed for React/Angular/Vue-controlled inputs to
register the change, then verifies the DOM value actually took. A field whose
value did not "stick" is marked needs-attention rather than reported as filled.

### Review before submit

#### REQ: review-and-submit

The side panel lists every field grouped by state — filled (high
confidence), low-confidence ("please check"), needs-attention (did not stick),
and unmapped — and lets the user edit any value before submitting. Every mapped
field we hold a value for is autofilled; **no field is withheld by default**,
and the review-before-submit screen is the sole guard against an unwanted value.
The extension never triggers the form's submit; the user clicks the site's own
submit button. A fill report summarizes "N filled, M to check, K learned".

## Acceptance Criteria

### AC: values-built-locally (verifies REQ:fetch-values-locally)

Scenario: fill set assembled without leaking profile values
Given a signed-in user with profile values
When the background worker builds the fill set from the served mapping
Then it produces {selector → value} pairs locally and no profile value is sent to the resolver or the mapping cache.

### AC: framework-controlled-input-registers-value (verifies REQ:apply-mapping)

Scenario: fill a React-controlled field
Given a form with a React-controlled input mapped to a profile value
When the applier fills that field
Then the framework's state reflects the new value and the field shows it after the dispatched events.

### AC: failed-fill-flagged-not-falsely-reported (verifies REQ:apply-mapping)

Scenario: value did not stick
Given an input whose value does not persist after the applier writes it
When the applier verifies the DOM value
Then the field is marked needs-attention and is not counted as filled in the report.

### AC: user-reviews-before-submission (verifies REQ:review-and-submit)

Scenario: human-in-the-loop submit
Given the applier has filled a form
When the fill completes
Then the side panel shows each field grouped by state and the extension does not submit the form until the user clicks the site's own submit control.

### AC: low-confidence-fields-flagged-for-review (verifies REQ:review-and-submit)

Scenario: surface uncertain fills
Given the served mapping marks one field as low-confidence
When the review panel renders
Then that field is shown in the "please check" group rather than as a confirmed fill.

### AC: held-values-not-withheld-by-default (verifies REQ:review-and-submit)

Scenario: skip-nothing policy
Given the user's profile holds a value for a mapped field, including a sensitive one
When the form is autofilled
Then that field is filled rather than withheld, and the user can review, edit, or clear it before submitting.

## Open Questions

None — resolved during specify (2026-06-30): no held field is withheld by default; every mapped value autofills and the review-before-submit screen is the guard (see REQ: review-and-submit).

---
*This document follows the https://specscore.org/feature-specification*
