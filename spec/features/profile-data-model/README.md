---
format: https://specscore.md/feature-specification
status: In Review
---

# Feature: Profile data model (contract schema)

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=request-change) |
**Status:** In Review
**Source Ideas:** profile-onboarding-wizard

## Summary

The shared contract schema the wizard writes and autofill reads: Profile aggregate, Driver (primary flag, NCB, convictions), Address with per-driver override, vehicle reference, cover basics.

## Problem

The wizard produces a profile and the autofill extension consumes it, but
`libs/extensions/requoter/contract` has no profile model today. Both sides need
**one shared definition** of what a profile is, or they will drift. This Feature
defines that schema — the types, their relationships, and the invariants — so the
wizard, the backend, and the autofill Features all speak the same vocabulary.

## Behavior

### Profile aggregate

#### REQ: profile-aggregate

The schema defines a per-Space `Profile` aggregate holding: a `proposer`
(account-holder identity), a list of `drivers`, one `vehicle` reference, a
residence `address`, and policy-level `coverStartDate`. It is persisted under the
Space (mirroring the Sneat module pattern) and exposes a stable shape the autofill
`profile-api` reads.

### Driver

#### REQ: driver-type

A `Driver` carries personal details, licence (type, number, years held),
occupation, **own `ncbYears`**, an optional list of convictions/penalty points,
and an `isPrimary` flag. Exactly one driver in a profile has `isPrimary = true`.
The `proposer` may reference a driver in the list or stand alone (non-driving
proposer).

### Address with per-driver override

#### REQ: address-type

The profile has one residence `address`; a `Driver` may carry an optional
`addressOverride`. Resolving a driver's address yields the override when present,
else the profile address.

### Vehicle reference

#### REQ: vehicle-reference

The profile references the car by Assetus `assetId` plus a small `displayCache`
(reg, make, model) and an `ownership` marker (`owned` | `prospective`). It does
**not** embed a forked copy of the asset; insurance-usage fields (annual mileage,
class of use, parking, modifications) live here on the profile side.

## Acceptance Criteria

### AC: exactly one primary driver

Scenario: primary-driver invariant
Given a profile with two or more drivers
When the profile is validated
Then exactly one driver has `isPrimary = true`, and validation fails if zero or more than one do.

### AC: driver address resolves to override then profile

Scenario: per-driver address override
Given a driver with an `addressOverride` set and a profile with a residence address
When that driver's address is resolved
Then the override is returned; and a driver without an override resolves to the profile address.

### AC: vehicle is referenced, not forked

Scenario: no embedded asset copy
Given a profile with a vehicle
When the vehicle is serialized
Then it contains an Assetus `assetId`, a display cache, and an ownership marker — and no full copy of the Assetus asset record.

### AC: NCB and convictions live on the driver

Scenario: per-driver risk fields
Given a profile with multiple drivers
When each driver is inspected
Then `ncbYears` and any convictions/penalty points are attributes of the individual driver, not of the profile.

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/feature-specification*

---
*This document follows the https://specscore.md/feature-specification*
