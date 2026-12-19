---
format: https://specscore.org/feature-specification
status: In Review
---

# Feature: Observe & learn from manual fills

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=request-change) |
**Status:** In Review
**Source Ideas:** ai-form-autofill

## Summary

With consent, capture what the user types into unmapped fields: route values to the profile and selector-to-key associations to the mapping cache.

## Problem

No mapping is ever complete on the first pass, and the user holds data we don't
yet have. When the user manually fills a field we couldn't map, that effort
should both enrich his own profile and teach the shared mapping — without
breaking the trust model. The captured **value** belongs only to the user's
profile; only the **selector↔key association** (no value) may improve the cache.

## Behavior

### Consented capture

#### REQ: capture-on-consent

For fields the served mapping did not cover, the content script observes what
the user types (on blur/submit) only when the user has opted in. Each capture is
`{field metadata, value}` held locally until the user confirms what to do with
it.

### Profile enrichment

#### REQ: enrich-profile

The captured **value** is sent to the ingest endpoint and saved to the user's
own profile under a schema key, only after the user confirms via the "save to
your profile?" prompt. To choose the key, the resolver classifies the field from
its **metadata only** (no value) into an existing schema key or proposes a new
one. If the proposed key is **new** (not in the contract schema), the value is
still saved immediately to the user's profile under that provisional key, but
the new key is **quarantined** from the shared contract schema until a human
reviews and names it.

### Mapping correction feedback

#### REQ: feed-mapping-correction

The **selector↔key association** (carrying no value) is submitted as a
`candidate` correction to the mapping cache, where it can later graduate to
`verified`. A user edit to an already-filled field is likewise captured as a
correction.

## Acceptance Criteria

### AC: capture-requires-opt-in

Requires opt-in.

Scenario: no observation without consent
Given the user has not opted into observe-&-learn
When the user types into an unmapped field
Then nothing is captured and nothing is sent to the backend.

### AC: captured-value-goes-only-to-the-profile

Value goes only to the profile.

Scenario: value routed to profile, not the cache
Given the user has opted in and fills an unmapped field
When the user confirms the "save to your profile?" prompt
Then the value is stored in the user's profile and no value is included in the mapping-correction payload sent to the cache.

### AC: field-classified-without-its-value

Classified without its value.

Scenario: privacy guard on classification
Given a captured unmapped field awaiting a schema key
When the resolver classifies it
Then the classification request contains the field metadata only and not the entered value.

### AC: association-improves-the-shared-mapping

Improves the shared mapping.

Scenario: learn the form for next time
Given the user confirms saving a captured field
When the selector↔key association is submitted
Then a `candidate` correction is recorded for that form's fingerprint.

### AC: new-schema-key-is-quarantined-from-the-contract

Schema key is quarantined from the contract.

Scenario: provisional key on a novel field
Given the classifier proposes a schema key that is not in the contract schema
When the captured value is saved
Then it is stored in the user's profile under the provisional key, and the new key is not added to the shared contract schema until a human approves it.

## Open Questions

None — resolved during specify (2026-06-30): a novel key is saved to the user's profile under a provisional key but quarantined from the shared contract until human review (see REQ: enrich-profile).

---
*This document follows the https://specscore.org/feature-specification*
