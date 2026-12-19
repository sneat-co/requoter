---
format: https://specscore.org/feature-specification
status: Approved
---

# Feature: Profile data model (contract schema)

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/profile-data-model?op=request-change) |
**Status:** Approved
**Source Ideas:** profile-onboarding-wizard

## Summary

The shared contract schema the wizard writes and autofill reads: many Profiles per Space, each with a proposer (linking to a driver when they drive), a drivers list (primary flag, NCB, convictions), an address with per-driver override, a vehicle reference, and a policy-level cover start date.

## Problem

The wizard produces a profile and the autofill extension consumes it, but
`libs/extensions/requoter/contract` has no profile model today. Both sides need
**one shared definition** of what a profile is, or they will drift. This Feature
defines that schema — the types, their relationships, and the invariants — so the
wizard, the backend, and the autofill Features all speak the same vocabulary.

## Behavior

> Field lists below are the **v1 required core**, derived from the AXA/AA mock
> forms (`fixtures/mock-insurers/`). The schema is **extensible** — optional
> fields are added as real forms demand — but these are the fields v1 commits to.

### Profile aggregate

#### REQ: profile-aggregate

A Space holds **zero or more** `Profile` aggregates, each identified by a stable
`id` (e.g. own car vs a "what if I buy X" prospective quote). A `Profile` holds:
a `proposer`, a `drivers` list (1..N), one `vehicle` reference, a residence
`address`, and a policy-level `coverStartDate`. `coverStartDate` is a plain
policy-level date and is the **only** cover field v1 commits to (the Summary's
"cover basics"); further cover fields are added as real forms demand. Profiles
persist under the Space (mirroring the Sneat module pattern); the autofill
`profile-api` selects a profile by `id`.

### Proposer

#### REQ: proposer

The `proposer` is the account-holder identity and the home of **contact** details.
The proposer **always** holds `email` and `phone`. The proposer's name
(`firstName`, `lastName`) is **optional** and authoritative only when the proposer
does **not** drive. When the proposer drives, the proposer carries a `driverId`
linking to an entry in the `drivers` list, and the proposer's name/DOB/licence are
read from that `Driver` — they are **not** duplicated on the proposer (the
proposer's own `firstName`/`lastName` are left unset). When the proposer does not
drive, the proposer holds `firstName` + `lastName` + contact, carries no
`driverId`, and is absent from the `drivers` list. So: a consumer reads the
proposer's name from the linked `Driver` when `driverId` is set, otherwise from the
proposer's own `firstName`/`lastName`.

### Driver

#### REQ: driver-type

A `Driver` carries: an **optional `contactId` referencing the `contactus` person**
it is (or becomes) — mirroring how the vehicle references an Assetus `assetId`. The
`contactId` is set once that contact exists, or when **reusing** an existing person
already in the Space, so onboarding does not duplicate someone the Space already
knows (see the `mvp` Feature's `reuse-existing-space-records`). Personal identity
`{title, firstName, lastName, dateOfBirth, maritalStatus}` is captured on the
`Driver` (and serves as the display copy when a `contactId` is linked — the profile
does **not** fork the full `contactus` record). The **insurance-specific** fields
live on the `Driver`, not on the contact: `licence {type, number, yearsHeld,
countryOfIssue}`; `occupation {title, employmentStatus}`; **own `ncbYears`**; an
optional `convictions` list of `{offence, date, penaltyPoints, banMonths}`; and an
`isPrimary` flag. Exactly one driver in a profile has `isPrimary = true`.

### Address with per-driver override

#### REQ: address-type

An `Address` is `{eircode, line1, line2, town, county}`. The profile has one
residence `address`; a `Driver` may carry an optional `addressOverride`. Resolving
a driver's address yields the override when present, else the profile address.

### Vehicle reference

#### REQ: vehicle-reference

The profile references the car by Assetus `assetId`, an `ownership` marker
(`owned` | `prospective`), and a small `displayCache {reg, make, model, year}`. It
does **not** embed a forked copy of the asset. Insurance-usage fields —
`{annualMileage, classOfUse, overnightParking, modifications}` — live here on the
profile side, not in Assetus.

## Acceptance Criteria

### AC: exactly-one-primary-driver (verifies REQ:driver-type)

Scenario: primary-driver invariant
Given a profile with two or more drivers
When the profile is validated
Then exactly one driver has `isPrimary = true`, and validation fails if zero or more than one do.

### AC: driver-address-resolves-to-override-then-profile (verifies REQ:address-type)

Scenario: per-driver address override
Given a driver with an `addressOverride` set and a profile with a residence address
When that driver's address is resolved
Then the override is returned; and a driver without an override resolves to the profile address.

### AC: vehicle-is-referenced-not-forked (verifies REQ:vehicle-reference)

Scenario: no embedded asset copy
Given a profile with a vehicle
When the vehicle is serialized
Then it contains an Assetus `assetId`, a display cache, and an ownership marker — and no full copy of the Assetus asset record.

### AC: driver-references-a-contactus-person-when-linked (verifies REQ:driver-type)

Scenario: driver links to a contact, not a fork
Given a driver that has been persisted as (or linked to) a `contactus` person
When the driver is serialized
Then it carries a `contactId` referencing that person and an optional display copy of the name — and no full copy of the `contactus` record; a driver not yet linked to a contact has an unset `contactId`.

### AC: ncb-and-convictions-live-on-the-driver (verifies REQ:driver-type)

Scenario: per-driver risk fields
Given a profile with multiple drivers
When each driver is inspected
Then `ncbYears` and any convictions/penalty points are attributes of the individual driver, not of the profile.

### AC: driving-proposer-links-without-duplicating (verifies REQ:proposer)

Scenario: proposer is also a driver
Given a proposer who drives
When the profile is inspected
Then the proposer carries contact details plus a `driverId` to a drivers-list entry, and the proposer record does not duplicate that driver's name/DOB/licence.

### AC: non-driving-proposer-keeps-contact-no-driver-link (verifies REQ:proposer)

Scenario: proposer does not drive
Given a proposer marked as not a driver
When the profile is inspected
Then the proposer holds name + contact, carries no `driverId`, and is absent from the drivers list while the list still has a primary driver.

### AC: a-space-can-hold-multiple-profiles (verifies REQ:profile-aggregate)

Scenario: multiple quote profiles
Given a Space with an owned-car profile
When the user creates a second profile for a prospective car
Then both profiles coexist under the Space, each addressable by its own `id`.

## Open Questions

None at this time.

## Rehearse Integration

`_tests/` stubs are scaffolded at planning time (one per AC), per project convention (matching the `mvp` Feature) — none are written at specify time. The invariant ACs here (single-primary-driver, address-override resolution, reference-not-fork for both vehicle and driver, driving vs non-driving proposer, multi-profile-per-Space) are **pure-function testable** against the in-memory model with no backend, so they make strong unit stubs.

---
*This document follows the https://specscore.org/feature-specification*
