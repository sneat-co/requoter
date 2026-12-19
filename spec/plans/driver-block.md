---
format: https://specscore.org/plan-specification
status: Implemented
---
# Plan: driver block

**Status:** Implemented
**Source Feature:** driver-block
**Date:** 2026-06-30
**Owner:** alex
**Supersedes:** —

## Summary

Implements the Driver block as a single drivers list operating on the
profile-data-model `IDriver`/`IProposer` types from
`@sneat/extension-requoter-contract` (`src/dto/profile/`). The list-mutation
logic (add, remove-with-floor, switch-primary, remove-with-reassignment, and
non-driving-proposer validation) lands as pure functions in
`@sneat/extension-requoter-internal` so each invariant is unit-testable in
isolation. The Ionic drivers-block UI lives in
`@sneat/extension-requoter-shared` and is wired to those pure functions. No new
DTO shapes are defined here; the plan consumes the contract types only.

## Approach

Decompose by invariant, building bottom-up so the UI sits on already-proven
logic. Task 1 establishes the pure add/remove module that every later task
builds on. Tasks 2-5 each layer one more invariant (primary switching, the
one-driver floor, primary reassignment on removal, non-driving proposer) onto
that module, ordered so dependencies are satisfied (primary-reassignment needs
both add/remove and switch-primary). Task 6 binds the shared Ionic UI to the
proven functions. Each task follows TDD: write a failing colocated `*.spec.ts`,
add the minimal implementation to pass, run `pnpm exec nx test
ext-requoter-<lib>`, then commit. Testing is the Definition of Done: a task is
complete only when its Vitest spec passes green.

## Tasks

### Task 1: Add/remove drivers pure functions

**Verifies:** driver-block#ac:add-and-remove-drivers
**Depends-On:** —
**Status:** complete

Create `libs/extensions/requoter/internal/src/lib/drivers/drivers-list.ts` with pure
`addDriver(drivers, driver)` and `removeDriver(drivers, driverId)` functions over the
contract `IDriver[]`. Drive it from a failing
`libs/extensions/requoter/internal/src/lib/drivers/drivers-list.spec.ts` asserting that
adding then removing yields the expected list, then add the minimal implementation and
commit once `pnpm exec nx test ext-requoter-internal` passes.

### Task 2: Switch-primary pure function

**Verifies:** driver-block#ac:switch-primary-moves-flag
**Depends-On:** 1
**Status:** complete

Add `switchPrimary(drivers, driverId)` to
`libs/extensions/requoter/internal/src/lib/drivers/drivers-list.ts`, setting the target
driver primary and clearing every other driver's primary flag. Extend
`drivers-list.spec.ts` with a failing case asserting exactly one primary after the
switch, implement minimally, then commit on green.

### Task 3: One-driver-floor guard on removal

**Verifies:** driver-block#ac:cannot-remove-only-driver
**Depends-On:** 1
**Status:** complete

Harden `removeDriver` in
`libs/extensions/requoter/internal/src/lib/drivers/drivers-list.ts` so removing the last
remaining driver is blocked (returns the unchanged list / throws a typed guard error).
Add a failing spec in `drivers-list.spec.ts` for the single-driver case, implement the
guard, and commit once `pnpm exec nx test ext-requoter-internal` is green.

### Task 4: Remove-with-reassignment of primary

**Verifies:** driver-block#ac:removing-primary-reassigns-primary
**Depends-On:** 1, 2
**Status:** complete

Add `removeDriverWithReassignment(drivers, driverId)` to
`libs/extensions/requoter/internal/src/lib/drivers/drivers-list.ts` that, when the removed
driver was primary, promotes a remaining driver via the Task 2 `switchPrimary` so exactly
one primary remains. Cover it with a failing two-driver spec in `drivers-list.spec.ts`,
add the minimal implementation, and commit on green.

### Task 5: Non-driving-proposer validation

**Verifies:** driver-block#ac:non-driving-proposer-supported
**Depends-On:** 1, 2
**Status:** complete

Add `validateDriversStep(profile)` to
`libs/extensions/requoter/internal/src/lib/drivers/drivers-list.ts` (consuming the contract
`IProposer`/`IProfileDbo`) asserting that when the proposer is marked not-a-driver they are
absent from the list, a different driver is primary, and proposer contact details are
retained. Add a failing spec in `drivers-list.spec.ts`, implement minimally, and commit
once `pnpm exec nx test ext-requoter-internal` passes.

### Task 6: Drivers-block Ionic UI

**Verifies:** driver-block#ac:add-and-remove-drivers, driver-block#ac:switch-primary-moves-flag, driver-block#ac:non-driving-proposer-supported
**Depends-On:** 1, 2, 5
**Status:** complete

Implemented as `DriversBlockComponent` (selector `requoter-drivers-block`) in
`libs/extensions/requoter/internal/src/lib/drivers/drivers-block.component.ts`
— placed in `internal` (not `shared`) so it can consume the co-located Task 1/2/5
pure functions without crossing the `shared !-> internal` nx boundary. The user
picks multiple drivers from the Space's existing people, reusing contactus via
**`CONTACTUS_SPACE_SERVICE` from `@sneat/extension-contactus-contract` only**
(cross-extension contract-only rule — never contactus `-shared`/`-internal`);
each chosen contact becomes an `IDriver` (contactId + names) managed by the pure
functions (add/switch-primary/remove-with-reassignment). TDD: 5 TestBed specs
(`drivers-block.component.spec.ts`, mock `CONTACTUS_SPACE_SERVICE`) green; nx lint
(module boundaries) + build clean; run `pnpm exec nx test ext-requoter-internal`.

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/plan-specification*
