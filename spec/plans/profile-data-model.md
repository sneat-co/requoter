---
format: https://specscore.org/plan-specification
status: Implemented
---
# Plan: Profile data model (contract schema)

**Status:** Implemented
**Source Feature:** profile-data-model
**Date:** 2026-06-30
**Owner:** alex
**Supersedes:** —

## Summary

Implements the Approved `profile-data-model` Feature as TypeScript types plus a
handful of pure helper functions in the existing contract lib
**`@sneat/extension-requoter-contract`** (`libs/extensions/requoter/contract`,
nx project `ext-requoter-contract`, Vitest). The Feature is a **contract schema**:
no backend, no UI, no persistence wiring — just the shared `Profile` /
`Proposer` / `Driver` / `Address` / vehicle-reference interfaces and the three
invariant/resolution helpers (`resolveDriverAddress`, `resolveProposerName`,
`validateProfile`) that the wizard, backend, and autofill Features will all
import. Every type lands with colocated `*.spec.ts` tests; the helpers are
pure-function testable with no emulator. New DTOs live under
`src/dto/profile/` and are re-exported through the existing barrels
(`src/dto/index.ts` → `src/index.ts`). All 8 Feature ACs are covered; none
deferred.

## Approach

**Leaf types first, aggregate last — one file/responsibility per task.** The
types form a small dependency chain: `Address` is referenced by both `Driver`
(`addressOverride`) and `Profile`; `Driver` is referenced by `Proposer`
(`driverId`) and `Profile`; the `vehicle` reference is independent; `Profile`
composes all of them. Tasks are ordered to respect that chain so no task
forward-references a type a later task introduces: Address (T1) → Driver (T2) →
Proposer (T3) → Vehicle reference (T4) → Profile aggregate (T5). Each task adds
one `src/dto/profile/<name>.ts` file, its `*.spec.ts`, and its barrel export, so
every task is independently testable and leaves the lib building green.

**Testing & coverage is definition-of-done per task.** Each type-only task
asserts its shape and invariants via Vitest (`describe`/`it`/`expect`, the
existing convention in `src/dto/list.spec.ts`); each helper task is driven
test-first (write the failing spec, then the pure function). Run a single task's
tests with `pnpm exec nx test ext-requoter-contract`. A task without meaningful
tests is not complete.

**No `any`, closed unions for enumerables.** `ownership`
(`'owned' | 'prospective'`), `employmentStatus`, licence `type`, etc. are string
literal unions, mirroring the closed-enum style already used for `ListType` in
`src/dto/list.ts`. Optional fields use `?:`; required identity/contact fields are
non-optional.

## Tasks

### Task 1: Address type + per-driver override resolver

**Verifies:** profile-data-model#ac:driver-address-resolves-to-override-then-profile
**Depends-On:** —
**Status:** complete

Add `src/dto/profile/address.ts` defining `IAddress { eircode?, line1, line2?,
town, county }` and a pure `resolveDriverAddress(profileAddress: IAddress,
driverOverride?: IAddress): IAddress` that returns the override when present else
the profile address. Test-first: a driver with an `addressOverride` resolves to
the override; one without resolves to the profile address. Export from
`src/dto/profile/index.ts` (new) wired into `src/dto/index.ts`.

### Task 2: Driver type (licence, occupation, NCB, convictions, isPrimary, contactId)

**Verifies:** profile-data-model#ac:ncb-and-convictions-live-on-the-driver, profile-data-model#ac:driver-references-a-contactus-person-when-linked
**Depends-On:** 1
**Status:** complete

Add `src/dto/profile/driver.ts`: `ILicence`, `IOccupation`, `IConviction`, and
`IDriver` carrying an optional `contactId` (reference to the `contactus` person,
mirroring `vehicle.assetId`), personal `{ title?, firstName, lastName,
dateOfBirth, maritalStatus? }`, `licence`, `occupation`, own `ncbYears`, optional
`convictions: IConviction[]`, optional `addressOverride: IAddress` (from Task 1),
and `isPrimary: boolean`. Tests assert: NCB/convictions are per-driver fields; a
linked driver carries a `contactId` and no embedded full contact, while an
unlinked driver has `contactId` unset. Export via the barrel.

### Task 3: Proposer type + name resolver (driving vs non-driving)

**Verifies:** profile-data-model#ac:driving-proposer-links-without-duplicating, profile-data-model#ac:non-driving-proposer-keeps-contact-no-driver-link
**Depends-On:** 2
**Status:** complete

Add `src/dto/profile/proposer.ts`: `IProposer { email, phone, firstName?,
lastName?, driverId? }` and a pure `resolveProposerName(proposer: IProposer,
drivers: IDriver[]): { firstName: string; lastName: string }` that reads the name
from the `Driver` referenced by `driverId` when set, else from the proposer's own
`firstName`/`lastName`. Test-first: a driving proposer (driverId set, own name
unset) resolves to the linked driver's name; a non-driving proposer holds its own
name, carries no `driverId`, and is absent from the drivers list. Export via the
barrel.

### Task 4: Vehicle reference type

**Verifies:** profile-data-model#ac:vehicle-is-referenced-not-forked
**Depends-On:** —
**Status:** complete

Add `src/dto/profile/vehicle.ts`: `IVehicleRef { assetId, ownership: 'owned' |
'prospective', displayCache: { reg, make, model, year }, annualMileage?,
classOfUse?, overnightParking?, modifications? }`. Tests assert a serialized
vehicle carries an Assetus `assetId`, a `displayCache`, and an `ownership` marker
— and **no** full copy of an Assetus asset record (reference-not-fork). Export via
the barrel.

### Task 5: Profile aggregate + primary-driver validator + barrel/build

**Verifies:** profile-data-model#ac:exactly-one-primary-driver, profile-data-model#ac:a-space-can-hold-multiple-profiles
**Depends-On:** 3, 4
**Status:** complete

Add `src/dto/profile/profile.ts`: `IProfileDbo` (extending the space-scoped /
created-metadata bases used elsewhere in the lib, e.g. `IWithSpaceIDs`,
`IWithCreated` from `@sneat/dto`) with `id`, `proposer` (Task 3), `drivers:
IDriver[]` (Task 2, 1..N), `vehicle: IVehicleRef` (Task 4), `address: IAddress`
(Task 1), and `coverStartDate`. Add a pure `validateProfile(p: IProfileDbo)` that
fails when zero or more than one driver has `isPrimary === true`. Test-first:
exactly-one-primary passes, zero/two fail; two profiles with distinct `id`s
coexist under one Space. Finalize `src/dto/profile/index.ts` exports through
`src/index.ts` and verify the lib builds + all specs pass
(`pnpm exec nx run-many -t test build --projects ext-requoter-contract`).

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/plan-specification*
