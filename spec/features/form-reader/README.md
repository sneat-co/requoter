---
format: https://specscore.org/feature-specification
status: In Review
---

# Feature: Form reader & field serializer

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/form-reader?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/form-reader?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/form-reader?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/form-reader?op=request-change) |
**Status:** In Review
**Source Ideas:** ai-form-autofill

## Summary

Detect insurer forms, serialize fields to metadata (no values), compute a stable form fingerprint.

## Problem

To autofill an insurer's form we must first understand it, and to map it with an
LLM without leaking PII we must extract a faithful description of every field
**without any user-entered values**. We also need a stable identity for "this
form" so a mapping can be cached and reused — and so a changed form is detected
rather than silently mis-filled.

## Behavior

### Form detection

#### REQ: detect-forms

The content script detects candidate forms on the page, tolerating dynamic and
multi-step rendering, and looks inside same-origin iframes and shadow DOM. It
exposes the detected form(s) to the rest of the extension; it never fills or
submits anything itself. Detection re-runs after DOM mutations settle (a short
settle window rather than reacting to every mutation), re-armed on SPA route
changes within a single page load.

### Field serialization

#### REQ: serialize-metadata-only

For each field the serializer emits metadata only — tag, input `type`, `name`,
`id`, `autocomplete`, `placeholder`, associated `<label>` text, nearby text, and
select option labels. It MUST NOT include any user-entered value. This is the
payload later sent to the backend resolver.

### Form fingerprint

#### REQ: compute-fingerprint

The script computes a form fingerprint of `domain` + `path-pattern` +
`structureHash`, where `structureHash` is derived from the ordered, normalized
field signatures (type + name/id + label), ignoring values and volatile
attributes. The same form yields the same hash across visits; a changed form
structure yields a different hash. The `structureHash` doubles as the cache
version.

## Acceptance Criteria

### AC: forms-detected-on-a-rendered-page

Detected on a rendered page.

Scenario: detect a multi-step insurer form
Given an insurer page that renders its quote form after initial load
When the content script scans the page
Then it reports the form and its fields once the form has rendered, including fields inside same-origin iframes.

### AC: serialized-payload-carries-no-values

Payload carries no values.

Scenario: privacy guard on serialization
Given a form whose fields already contain user-entered text
When the serializer produces the field-metadata payload
Then no field value appears anywhere in the payload, only field metadata.

### AC: fingerprint-is-stable-across-visits

Is stable across visits.

Scenario: same form, same hash
Given the same insurer form is loaded on two separate visits
When the fingerprint is computed each time
Then the `structureHash` is identical on both visits.

### AC: fingerprint-changes-when-the-form-changes

Changes when the form changes.

Scenario: changed form, new hash
Given an insurer form whose field set or structure has changed
When the fingerprint is computed
Then the `structureHash` differs from the previously computed hash for that form.

## Open Questions

None — resolved during specify (2026-06-30): detection re-runs after a short DOM-mutation settle window, re-armed on SPA route changes (see REQ: detect-forms).

---
*This document follows the https://specscore.org/feature-specification*
