---
format: https://specscore.md/feature-specification
status: In Review
---

# Feature: Assetus car integration

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/assetus-car-integration?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/assetus-car-integration?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/assetus-car-integration?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/assetus-car-integration?op=request-change) |
**Status:** In Review
**Source Ideas:** profile-onboarding-wizard

## Summary

Select or create a car via Assetus (owned or prospective), store a reference plus display cache, convert prospective to owned, and suppress reminders for prospective cars.

## Problem

A car is an ecosystem asset, not a ReQuoter-local record — Assetus is its
canonical home, and other modules (reminders, Surpriseless budgeting) read it. So
the wizard's Car step must integrate with Assetus rather than fork the car. It
must also handle the common case of quoting a car the user is only **considering
buying**, which must not look "owned" to the rest of the ecosystem. The profile
links to the asset per [[profile-data-model]]'s `vehicle-reference`.

## Behavior

### Owned vs prospective

#### REQ: owned-or-prospective

The Car step asks whether the car is **owned** or **prospective** (being
considered). Owned cars are selected from, or created in, Assetus as owned assets.
Prospective cars are created in Assetus flagged **non-owned/prospective** and are
never presented as owned.

### Select or create via Assetus

#### REQ: select-or-create

For an owned car the user can **select** an existing Assetus asset in the Space or
**create** a new one (with consent). Creation and selection both go through
Assetus's APIs; ReQuoter never writes the asset record directly to storage.

### Reference plus display cache

#### REQ: reference-and-cache

The profile stores the Assetus `assetId`, an `ownership` marker, and a small
display cache (reg/make/model), and re-reads live from Assetus when the asset is
used. It never stores a forked copy of the asset.

### No reminders for prospective

#### REQ: prospective-no-reminders

A prospective car does not generate ownership reminders (service, insurance, tax)
or feed Surpriseless as a confirmed commitment. When the user acquires it, the car
**converts to owned** (Assetus "purchased" lifecycle) and only then becomes
reminder-eligible.

## Acceptance Criteria

### AC: prospective car is created non-owned

Scenario: quoting a car under consideration
Given the user marks the Car step as a car they are considering
When the car is saved
Then it is created in Assetus flagged non-owned/prospective, and is not shown anywhere as an owned asset.

### AC: owned car selected from existing assets

Scenario: reuse an existing asset
Given the Space already holds a car in Assetus
When the user picks it in the Car step
Then the profile references that asset's id with no duplicate asset created.

### AC: profile keeps a reference, not a copy

Scenario: reference + cache
Given a saved car (owned or prospective)
When the profile vehicle is inspected
Then it holds the Assetus assetId, ownership marker, and display cache only, and the live asset is re-read from Assetus when used.

### AC: prospective generates no reminders until converted

Scenario: prospective then purchased
Given a prospective car on a profile
When reminders/budgeting are evaluated, then the user later converts it to owned
Then no ownership reminders fire while prospective, and reminder-eligibility begins only after conversion to owned.

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/feature-specification*

---
*This document follows the https://specscore.md/feature-specification*
