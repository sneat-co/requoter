---
format: https://specscore.md/plan-specification
status: Draft
---
# Plan: ReQuoter backend orchestration endpoint

**Status:** Draft
**Source Feature:** requoter-backend
**Date:** 2026-06-30
**Owner:** alex
**Supersedes:** —

## Summary

Implements the **greenfield** ReQuoter Go backend module (`requoter/backend/`, none
exists today) that exposes `POST /v0/requoter/onboard` and orchestrates the
**existing** canonical-module facades — it re-models nothing. It **reuses** the
request DTOs `dto4assetus.CreateAssetRequest`/`AddVehicleRecordRequest`,
`dto4contactus.CreateContactRequest`/`CreatePersonRequest`, and the insurance
record (see Open Questions), calling `facade4assetus.CreateAsset`/`AddVehicleRecord`,
`facade4contactus.CreateContact`/`CreateMember`, and the insurance facade. It adds
only a thin `dal4requoter`/`dbo4requoter` profile store (FillLess composition). The
module mirrors the `assetus` backend layout and registers via `requoterext.Extension()`.

## Approach

Build the module skeleton + registration first (Task 1) so routes are served, then
the authenticated onboard handler + DTO (Task 2), then the facade orchestration for
**car + drivers** (Task 3 — the insurance step is gated on the modeling decision in
Open Questions), the profile store (Task 4), the partial-failure contract (Task 5),
and a real-stack emulator e2e (Task 6, per the eventus/rsvp-express harness). Each
task is TDD where Go testing allows (facade/unit tests against dalgo in-memory or the
emulator). Reuse over rebuild throughout: the canonical request DTOs and facades are
imported, never re-implemented.

## Tasks

### Task 1: Module skeleton + sneat-go registration

**Verifies:** requoter-backend#ac:endpoint-registered-and-authenticated
**Depends-On:** —
**Status:** planning

Create the greenfield `requoter/backend/` Go module: `const4requoter` (`ExtensionID = "requoter"`), `requoterext/module.go` (`Extension()` via `extension.NewExtension` + `RegisterRoutes`), and `api4requoter/routes.go` registering `POST /v0/requoter/onboard`. Register the module in sneat-go (the `standard_extensions` list or the `sneatmain` extras, with the `go.mod` require/replace). Assert an unauthenticated request is rejected and the route resolves.

### Task 2: Onboard DTO + authenticated handler

**Verifies:** requoter-backend#ac:onboard-creates-records
**Depends-On:** 1
**Status:** planning

Add `dto4requoter` (the onboarding request/response — **reusing/embedding** `dto4assetus.CreateAssetRequest`/`AddVehicleRecordRequest`, `dto4contactus.CreateContactRequest`/`CreatePersonRequest`, and the insurance request) and `api4requoter/http_onboard.go` using the standard `apicore.VerifyAuthenticatedRequestAndDecodeBody` → facade → `apicore.ReturnJSON` pattern, returning the created ids incl. `profileId`.

### Task 3: Facade orchestration — car + drivers

**Verifies:** requoter-backend#ac:records-created-via-module-facades
**Depends-On:** 2
**Status:** planning

Implement `facade4requoter.Onboard` calling, sequentially under one authenticated/space-scoped context, `facade4assetus.CreateAsset` (+ `AddVehicleRecord`) for the car and `facade4contactus.CreateContact`/`CreateMember` for the drivers/family. **The insurance-contract step is deferred to the Open-Questions modeling decision** (Calendarius happening vs Assetus insurance document) and added once confirmed. Assert records land under each module's `/spaces/{spaceID}/ext/<module>/...` with no requoter-local duplicate.

### Task 4: Profile store (FillLess composition)

**Verifies:** requoter-backend#ac:profile-persisted-as-composition
**Depends-On:** 3
**Status:** planning

Add `dal4requoter`/`dbo4requoter` persisting the profile under `/spaces/{spaceID}/ext/requoter/profiles/{id}` — a thin composition referencing `assetId`/`contactId`s/insurance-record id plus the orphan cover + vehicle-usage fields, no duplication. Assert read-back shows references + orphan fields only.

### Task 5: Sequential partial-failure contract

**Verifies:** requoter-backend#ac:partial-failure-is-reported
**Depends-On:** 3
**Status:** planning

Make `Onboard` return the fixed contract — `created` refs (`assetId`, `contactIds`, insurance id, `profileId` as reached) + a `failedStep` — and never report overall success when a step fails. Assert that forcing one facade call to fail surfaces created-so-far + the failed step.

### Task 6: Real-stack emulator e2e smoke

**Verifies:** requoter-backend#ac:onboard-creates-records
**Depends-On:** 4, 5
**Status:** planning

Per the eventus/rsvp-express harness ([[eventus-e2e-harness]] in memory): boot sneat-go (root `main.go`/`sneatmain.Main`) with the requoter module registered against Firebase Auth + Firestore emulators; seed a user + family space; `POST /v0/requoter/onboard`; assert 201 and the records under each module's `/spaces/{spaceID}/ext/<module>/...` path plus the requoter profile. Add a `scripts/backend-onboard-smoke.sh` mirroring the rsvp-express pattern.

## Open Questions

- **🔴 Insurance-contract modeling (BLOCKS Task 3's insurance step).** The
  requoter-backend feature currently models the current insurance contract as a
  **Calendarius happening** (`facade4calendarius.CreateHappening`). However Assetus
  already defines an **`insurance` document type** (`IAssetDocumentExtra` +
  `standardDocTypesByID.insurance`, commented "the Assetus side of the ReQuoter car
  re-quote") — and that code is in the user's **active assetus WIP**. Per the
  reuse-existing-code directive, the insurance contract may instead be an **Assetus
  insurance document on the car asset**. This must be confirmed with the user (it
  intersects their in-flight work) before the insurance orchestration step is built;
  car + drivers (Task 3) and the rest proceed regardless.

---
*This document follows the https://specscore.md/plan-specification*
