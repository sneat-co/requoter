---
format: https://specscore.org/feature-specification
status: In Review
---

# Feature: Mapping resolver & shared cache

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mapping-resolver-cache?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mapping-resolver-cache?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mapping-resolver-cache?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mapping-resolver-cache?op=request-change) |
**Status:** In Review
**Source Ideas:** ai-form-autofill

## Summary

Resolve schema-key to form-field mappings via a hosted LLM on cache miss, store in a shared fingerprint-keyed cache with candidate/verified trust states and override merge.

## Problem

Calling an LLM on every form fill would be slow, costly, and repetitive — most
insurer forms are identical for every user. We need a shared cache keyed by form
fingerprint so a form is mapped once and reused, an LLM resolver that runs only
on a miss, and a trust model so a wrong shared mapping cannot silently mis-fill
PII for many people. The resolver must see field metadata + schema key names
only — never values.

## Behavior

### Shared mapping cache

#### REQ: cache-by-fingerprint

The backend stores mappings keyed by form fingerprint (`domain` + `path-pattern`
+ `structureHash`) in a cache shared across all users. `get(fingerprint)`
returns the stored mapping (with overrides merged) or a miss; `put` stores a
resolved mapping. Because `structureHash` is the version, a changed form is a
cache miss rather than a stale hit.

### LLM resolution on miss

#### REQ: resolve-on-miss

On a cache miss the resolver sends the field metadata + the list of schema key
*names* (never values) to a hosted LLM and receives `key → selector` pairs each
with a confidence score. The result is stored as a `candidate` mapping and
returned for immediate use.

### Trust states and serving precedence

#### REQ: trust-states

Each stored mapping carries a trust state: `candidate` (LLM-computed, not yet
trusted) or `verified`. A `candidate` graduates to `verified` automatically
after N successful uses with no user correction (N configurable). The team can
also manually verify or revoke any mapping, and a manual verdict overrides the
automatic one. When serving, precedence is verified override → verified
mapping → candidate. Low-confidence and `candidate`-sourced fields are flagged
so downstream UI can mark them for review.

### Override merge

#### REQ: override-merge

Curated and user-submitted corrections are stored as overrides and merged over
the base mapping: an override can add, replace, or remove a field mapping. The
merged result is what `get` returns.

## Acceptance Criteria

### AC: second-visit-to-a-known-form-is-a-cache-hit

Visit to a known form is a cache hit.

Scenario: reuse a cached mapping
Given a form fingerprint already has a stored mapping
When `get(fingerprint)` is called
Then the stored mapping is returned without invoking the LLM.

### AC: resolver-receives-no-values

Receives no values.

Scenario: privacy guard on resolution
Given a cache miss for a form
When the resolver builds the LLM request
Then the request contains only field metadata and schema key names, and no profile values.

### AC: verified-override-wins-over-candidate

Override wins over candidate.

Scenario: serving precedence
Given a form has both a `candidate` mapping and a `verified` override for the same field
When the mapping is served
Then the served selector for that field comes from the verified override.

### AC: changed-form-does-not-return-stale-mapping

Form does not return stale mapping.

Scenario: version via structure hash
Given a stored mapping for a form whose `structureHash` has since changed
When `get` is called with the new fingerprint
Then it returns a miss rather than the mapping stored under the old hash.

### AC: candidate-graduates-after-n-uncorrected-uses

Graduates after N uncorrected uses.

Scenario: automatic graduation
Given a `candidate` mapping that has been used N times with no user correction
When the next successful use is recorded
Then its trust state becomes `verified`, unless a manual verify/revoke verdict has already been set.

## Open Questions

None — resolved during specify (2026-06-30): graduation is automatic after N uncorrected uses with a manual verify/revoke override (see REQ: trust-states). The value of N is a tuning parameter for implementation.

---
*This document follows the https://specscore.org/feature-specification*
