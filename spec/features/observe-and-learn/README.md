---
format: https://specscore.md/feature-specification
status: In Review
---

# Feature: Observe & learn from manual fills

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/observe-and-learn?op=request-change) |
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
one.

### Mapping correction feedback

#### REQ: feed-mapping-correction

The **selector↔key association** (carrying no value) is submitted as a
`candidate` correction to the mapping cache, where it can later graduate to
`verified`. A user edit to an already-filled field is likewise captured as a
correction.

## Acceptance Criteria

### AC: capture requires opt-in

Scenario: no observation without consent
Given the user has not opted into observe-&-learn
When the user types into an unmapped field
Then nothing is captured and nothing is sent to the backend.

### AC: captured value goes only to the profile

Scenario: value routed to profile, not the cache
Given the user has opted in and fills an unmapped field
When the user confirms the "save to your profile?" prompt
Then the value is stored in the user's profile and no value is included in the mapping-correction payload sent to the cache.

### AC: field classified without its value

Scenario: privacy guard on classification
Given a captured unmapped field awaiting a schema key
When the resolver classifies it
Then the classification request contains the field metadata only and not the entered value.

### AC: association improves the shared mapping

Scenario: learn the form for next time
Given the user confirms saving a captured field
When the selector↔key association is submitted
Then a `candidate` correction is recorded for that form's fingerprint.

## Open Questions

- Whether a proposed new schema key needs human review before it is added to the contract schema.

---
*This document follows the https://specscore.md/feature-specification*

---
*This document follows the https://specscore.md/feature-specification*
