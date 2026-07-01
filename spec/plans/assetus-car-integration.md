---
format: https://specscore.md/plan-specification
status: Approved
---
# Plan: assetus car integration

**Status:** Approved
**Source Feature:** assetus-car-integration
**Date:** 2026-06-30
**Owner:** alex
**Supersedes:** —

## Summary

Integrate the wizard's Car step with Assetus so a car is referenced, never forked.
Service logic lands in `@sneat/extension-requoter-internal` (an Assetus vehicle
port plus reminder/budgeting eligibility), the `IVehicleRef` shape is consumed
from `@sneat/extension-requoter-contract` under `src/dto/profile/`, and the
owned/prospective selection UI lives in `@sneat/extension-requoter-shared`. The
profile stores only `assetId` + `ownership` + a small display cache
(reg/make/model/year) and re-reads the live asset from Assetus on use. Prospective
cars are created flagged non-owned, fire no reminders and feed no Surpriseless
commitment until converted to owned. ReQuoter never writes the asset record
directly; all creation and selection go through Assetus APIs.

## Approach

Build inside-out so the UI rests on tested service logic. Task 1 establishes the
`IVehicleRef` mapping helper (the reference-plus-cache contract) that every other
task depends on. Tasks 2 and 3 add the two Assetus write/select paths (create
owned/prospective, select existing without duplicating) on top of that mapper.
Task 4 adds the cross-module eligibility rule (prospective suppressed, conversion
to owned makes it reminder-eligible) which is independent of the UI. Task 5 wires
the shared Car-step UI onto the tested internal services last. Every task is
test-is-DoD: write a failing colocated Vitest spec first, add the minimal
implementation to make it pass, then commit. Run a lib's suite with
`pnpm exec nx test ext-requoter-<contract|internal|shared>`.

## Tasks

### Task 1: Build IVehicleRef mapper from an Assetus asset

**Verifies:** assetus-car-integration#ac:profile-keeps-reference-not-copy
**Depends-On:** —
**Status:** complete

`assetToVehicleRef(asset)` in `libs/extensions/requoter/internal/src/lib/assetus/asset-to-vehicle-ref.ts` maps a live Assetus vehicle asset (`IAssetVehicleContext` from `@sneat/mod-assetus-core`) to the contract `IVehicleRef` — `assetId`, an `ownership` marker (possessed→owned, undisclosed→prospective), and a `displayCache` of make/model/reg/year only, never a forked copy. `asset-to-vehicle-ref.spec.ts` (5 tests) asserts the ref references the id, builds the cache, derives ownership, and tolerates a missing extra. It is consumed by the profile read/compose service behind `REQUOTER_PROFILE_SERVICE`.

**Notes:** The remaining tasks (2–5: create owned/prospective via Assetus, select-without-duplicate, prospective-no-reminders, and the Car-step selection UI) are the write side and stay `planning` — the MVP onboarding creates the car server-side (`facade4requoter.Onboard`), so the frontend read primitive landed first to power the profile-details view.

### Task 2: Create owned/prospective car via Assetus

**Verifies:** assetus-car-integration#ac:prospective-created-non-owned
**Depends-On:** 1
**Status:** planning

Add an `AssetusVehicleService` in `libs/extensions/requoter/internal/src/lib/services/assetus-vehicle.service.ts` whose `createVehicle({ ownership })` calls Assetus's create API and flags prospective cars non-owned, returning a ref via the Task 1 mapper. The colocated `assetus-vehicle.service.spec.ts` asserts a prospective create is flagged non-owned (never returned as owned) and that ReQuoter never writes the asset record directly; register the service in `provide-requoter-internal.ts`.

### Task 3: Select an existing Assetus asset without duplicating

**Verifies:** assetus-car-integration#ac:owned-car-selected-from-existing
**Depends-On:** 1
**Status:** planning

Extend `AssetusVehicleService` (same `assetus-vehicle.service.ts`) with `selectVehicle(assetId)` that references an existing Space asset through Assetus and produces an `IVehicleRef` via the Task 1 mapper. Add specs in `assetus-vehicle.service.spec.ts` proving selecting an existing car yields a ref to that asset's id with no duplicate asset created.

### Task 4: Suppress reminders/budgeting for prospective, enable on conversion

**Verifies:** assetus-car-integration#ac:prospective-no-reminders-until-converted
**Depends-On:** 1
**Status:** complete

Eligibility logic in `libs/extensions/requoter/internal/src/lib/assetus/vehicle-eligibility.ts` (pure functions, not an Angular service): `isReminderEligible(ref)` and `isCommitmentForSurpriseless(ref)` are both false while prospective; `convertToOwned(ref)` flips ownership (returning a new ref) so the same car becomes reminder-eligible. `vehicle-eligibility.spec.ts` (4 tests) asserts no reminders/commitment for a prospective ref and eligibility after conversion.

**Notes:** Implemented as pure functions over `IVehicleRef` (testable, DI-free) rather than a service class — the Assetus "purchased" lifecycle write that persists the conversion belongs with the vehicle write service (Task 2/3).

### Task 5: Car step owned/prospective selection UI

**Verifies:** assetus-car-integration#ac:prospective-created-non-owned, assetus-car-integration#ac:owned-car-selected-from-existing
**Depends-On:** 2, 3
**Status:** planning

Add the Ionic Car-step component under `libs/extensions/requoter/shared/src/lib/pages/car-step/car-step.component.ts` (+ `.html`) offering the owned-vs-prospective choice and select-or-create, delegating to `AssetusVehicleService`. The colocated `car-step.component.spec.ts` asserts choosing "considering" routes to a non-owned create and picking an existing asset routes to `selectVehicle` with no duplicate; minimal impl to green; commit.

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/plan-specification*
