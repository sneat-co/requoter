---
format: https://specscore.org/plan-specification
status: Implemented
---
# Plan: assetus car integration

**Status:** Implemented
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

**Notes:** This read primitive landed first (it powers the profile-details view via `REQUOTER_PROFILE_SERVICE`); the write/select tasks (2, 3, 5) and eligibility (4) followed. The Car step is built standalone — the MVP onboarding still creates the car server-side (`facade4requoter.Onboard`), so wiring the Car step into onboarding (onboard references a pre-selected `assetId`) remains a tracked follow-up on the onboard contract.

### Task 2: Create owned/prospective car via Assetus

**Verifies:** assetus-car-integration#ac:prospective-created-non-owned
**Depends-On:** 1
**Status:** complete

`AssetusVehicleService` in `libs/extensions/requoter/internal/src/lib/services/assetus-vehicle.service.ts` — `createVehicle({ownership})` calls Assetus's `AssetService.createAsset` and flags a prospective car non-owned (`possession: 'undisclosed'`, `status: 'draft'`), returning an `IVehicleRef` via the Task 1 mapper (never returned as owned). `assetus-vehicle.service.spec.ts` (4 tests) asserts the encoding + that ReQuoter never writes the asset record directly. Bound behind `REQUOTER_VEHICLE_SERVICE` (contract token) by the route-scoped `provideRequoterVehicle()` (needs Assetus's AssetService, so not app-root).

**Notes:** Prospective encoding (undisclosed/draft) mirrors the read mapper and is documented as swappable if the Assetus session defines a canonical marker. The created/updated audit fields are cast (server-set by the Assetus create endpoint). Wiring this into the onboarding flow (so onboard references a pre-selected `assetId` instead of creating the car server-side) is a separate follow-up on the onboard contract.

### Task 3: Select an existing Assetus asset without duplicating

**Verifies:** assetus-car-integration#ac:owned-car-selected-from-existing
**Depends-On:** 1
**Status:** complete

`AssetusVehicleService.selectVehicle(assetId)` references an existing space asset through `AssetService.watchAssetByID` and produces an `IVehicleRef` via the Task 1 mapper; `watchVehicles(space)` lists existing vehicles for the picker. The spec proves selecting yields a ref to that asset's id with **no create call** (no duplicate).

### Task 4: Suppress reminders/budgeting for prospective, enable on conversion

**Verifies:** assetus-car-integration#ac:prospective-no-reminders-until-converted
**Depends-On:** 1
**Status:** complete

Eligibility logic in `libs/extensions/requoter/internal/src/lib/assetus/vehicle-eligibility.ts` (pure functions, not an Angular service): `isReminderEligible(ref)` and `isCommitmentForSurpriseless(ref)` are both false while prospective; `convertToOwned(ref)` flips ownership (returning a new ref) so the same car becomes reminder-eligible. `vehicle-eligibility.spec.ts` (4 tests) asserts no reminders/commitment for a prospective ref and eligibility after conversion.

**Notes:** Implemented as pure functions over `IVehicleRef` (testable, DI-free) rather than a service class — the Assetus "purchased" lifecycle write that persists the conversion belongs with the vehicle write service (Task 2/3).

### Task 5: Car step owned/prospective selection UI

**Verifies:** assetus-car-integration#ac:prospective-created-non-owned, assetus-car-integration#ac:owned-car-selected-from-existing
**Depends-On:** 2, 3
**Status:** complete

`CarStepComponent` at `libs/extensions/requoter/shared/src/lib/pages/car-step/car-step.component.ts` offers the owned-vs-prospective choice and select-or-create, delegating to the `REQUOTER_VEHICLE_SERVICE` contract token (shared imports only the contract; the impl is provided route-scoped). `car-step.component.spec.ts` (5 tests) asserts choosing "considering" routes to a prospective create and picking an existing car routes to `selectVehicle` with no create.

**Notes:** Built standalone (takes a `$space` input, emits the chosen `IVehicleRef`); it is NOT yet mounted into the onboarding flow — that integration (replacing the current name-only car-block + server-side creation with select/create-via-Assetus) is the tracked follow-up on the onboard contract.

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/plan-specification*
