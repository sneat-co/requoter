---
format: https://specscore.org/feature-specification
status: Approved
---

# Feature: Driver block

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/driver-block?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/driver-block?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/driver-block?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/driver-block?op=request-change) |
**Status:** Approved
**Source Ideas:** profile-onboarding-wizard

## Summary

Manage drivers as a single list: add/remove, switch primary, support a non-driving proposer, and per-driver licence/occupation/NCB/convictions.

## Problem

Real quotes have one or more drivers, one of whom is primary, and the
account-holder may or may not drive. Modelling "you" separately from "additional
drivers" duplicates structure and misrepresents the domain. This Feature is the
single drivers block: one list, one switchable primary, an explicit
proposer-driver relationship, operating on the [[profile-data-model]] `Driver`.

## Behavior

### Single driver list

#### REQ: driver-list

Drivers are managed as one list of 1..N entries; the user can **add** and
**remove** drivers. Each entry edits its own personal details, licence,
occupation, NCB years, and optional convictions/penalty points. Removing the
current primary requires another driver to become primary (see `switch-primary`).

### Switch primary

#### REQ: switch-primary

Exactly one driver is primary at any time. The user can switch the primary to any
other driver; doing so clears the previous primary's flag. A profile can never end
a step with zero primaries or more than one.

### Non-driving proposer

#### REQ: non-driving-proposer

The account-holder (proposer) is by default the primary driver, but the user can
mark the proposer as **not a driver**. In that case the proposer's identity/contact
is retained on the profile, the proposer is absent from the drivers list, and a
different driver is primary. The drivers list still requires at least one driver.

## Acceptance Criteria

### AC: add-and-remove-drivers (verifies REQ:driver-list)

Scenario: manage the list
Given a profile with one driver
When the user adds a second driver and then removes the first
Then the list reflects the changes and still contains at least one driver.

### AC: switch-primary-moves-flag (verifies REQ:switch-primary)

Scenario: switch primary
Given a profile whose primary is driver A
When the user makes driver B primary
Then driver B is primary, driver A is no longer primary, and exactly one driver is primary.

### AC: cannot-remove-only-driver (verifies REQ:driver-list)

Scenario: list floor
Given a profile with exactly one driver
When the user tries to remove that driver
Then the removal is blocked (the drivers list must retain at least one driver).

### AC: non-driving-proposer-supported (verifies REQ:non-driving-proposer)

Scenario: proposer does not drive
Given the user marks the proposer as not a driver
When the drivers step is validated
Then the proposer is absent from the drivers list, a different driver is flagged primary, and the proposer's contact details remain on the profile.

### AC: removing-primary-reassigns-primary (verifies REQ:driver-list)

Scenario: removing the current primary
Given a profile with two drivers where driver A is primary
When driver A (the primary) is removed
Then the remaining driver becomes primary and the profile still has exactly one primary.

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/feature-specification*
