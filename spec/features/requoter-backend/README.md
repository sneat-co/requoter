---
format: https://specscore.md/feature-specification
status: In Review
---

# Feature: ReQuoter backend orchestration endpoint

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/requoter-backend?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/requoter-backend?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/requoter-backend?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/requoter-backend?op=request-change) |
**Status:** In Review
**Source Ideas:** —

## Summary

Thin Sneat-Go module exposing one authenticated, space-scoped onboarding endpoint that orchestrates the canonical module facades to create a quote-ready profile in a single call.

## Problem

ReQuoter is a frontend extension, but completing onboarding must create records
across **three** canonical Sneat modules (`Assetus`, `contactus`, `Calendarius`)
in one space. Doing that as several separate calls from the browser is fragile
(partial failure, no single auth/space context) and leaks orchestration into the
client. The MVP integration ([[mvp]]) chose a **thin requoter Go backend** as the
seam: one authenticated, space-scoped endpoint that orchestrates the modules'
**own** facades, so the frontend makes a single call and the storage-engine choice
(Phase 2) sits below the facades. This Feature defines that endpoint.

## Behavior

The endpoint is a thin orchestrator: it authenticates, resolves the space, and
calls each canonical module's own backend facade in sequence — it owns no copy of
those modules' data. It mirrors the established sneat-go module layout (`assetus`
as the template): `requoter/backend/{const4requoter, dto4requoter,
facade4requoter, api4requoter, requoterext}`.

### Onboarding endpoint

#### REQ: onboard-endpoint

The module MUST expose `POST /v0/requoter/onboard`, authenticated and space-scoped,
accepting one onboarding request (the car, the drivers/family, and the current
insurance contract) and returning a result that references the records it created.
It MUST use the standard sneat-go handler pattern
(`apicore.VerifyAuthenticatedRequestAndDecodeBody` → facade → `apicore.ReturnJSON`).

### Facade orchestration

#### REQ: facade-orchestration

Completing onboarding MUST create the canonical records through each module's **own**
backend facade — `facade4assetus.CreateAsset` (plus `AddVehicleRecord`),
`facade4contactus.CreateContact`/`CreateMember`, and
`facade4calendarius.CreateHappening` — under the same authenticated,
space-scoped context. The module MUST NOT re-implement or directly write those
modules' persistence; each owns its `/spaces/{spaceID}/ext/<module>/...` data.

### Sequential execution and partial failure

#### REQ: sequential-partial-failure

Because the codebase has **no cross-module transaction primitive**, the orchestrator
calls the facades sequentially (each opens its own dal worker transaction). On a
failure partway through, the response MUST identify which records were created and
which step failed via a **fixed contract** — named `created` references (the ids
produced so far: `assetId`, `contactIds`, `happeningId`) and a `failedStep`
identifier — so the result is testable, not free-form prose. The endpoint MUST NOT
report overall success when any step failed.

**Scope boundary (create-only):** this Feature deliberately covers **creation**
only. The returning-user **reuse/idempotency** path — referencing an existing
`Assetus` car or `contactus` person instead of duplicating it (MVP
`reuse-existing-space-records`) — is **out of scope here** and owned by the MVP
integration / a sibling feature, not silently assumed.

### Module registration

#### REQ: module-registration

The module MUST be packaged as a sneat-go extension
(`requoterext.Extension()` via `extension.NewExtension` + `RegisterRoutes`) and
registered into the running server (either the `standard_extensions` list or the
`sneatmain` extras), so `/v0/requoter/*` is served and the extension's CORS
known-hosts are applied. Unauthenticated requests MUST be rejected.

## Acceptance Criteria

### AC: onboard-creates-records (verifies REQ:onboard-endpoint)

Scenario: one call creates the quote records
Given an authenticated Space member posting a valid onboarding request
When `POST /v0/requoter/onboard` is handled
Then it returns 201 with references to the created `Assetus` asset, `contactus` people, and `Calendarius` happening.

### AC: records-created-via-module-facades (verifies REQ:facade-orchestration)

Scenario: records land in each module's own store
Given a completed onboarding call
When the resulting data is inspected
Then the car exists under `/spaces/{spaceID}/ext/assetus/...`, the people under `.../ext/contactus/...`, and the happening under `.../ext/calendarius/...` (created via their facades), with no requoter-local duplicate of those records.

### AC: partial-failure-is-reported (verifies REQ:sequential-partial-failure)

Scenario: a mid-sequence failure is surfaced
Given onboarding where one facade call (e.g. `CreateHappening`) fails after earlier calls succeeded
When the endpoint returns
Then the response identifies the records already created and the step that failed, and does not report overall success.

### AC: endpoint-registered-and-authenticated (verifies REQ:module-registration)

Scenario: the route is served and guarded
Given the requoter module registered in a running sneat-go server
When an unauthenticated request hits `POST /v0/requoter/onboard`
Then it is rejected as unauthenticated; and an authenticated member request is routed to the onboarding handler.

## Open Questions

- **Where does the ReQuoter/FillLess profile persist?** The MVP feature lists "the
  FillLess/ReQuoter profile" among the records onboarding creates, but its
  persistence owner is **undecided and tied to the FillLess architecture** (FillLess
  is the consent + field-mapping broker that may own the profile and orphan identity
  fields). Options: **(a)** requoter-backend persists an `IProfileDbo` (references to
  `assetId`/`contactId`s/happening id plus cover + vehicle-usage fields) under
  `/spaces/{spaceID}/ext/requoter/profiles/{id}` — which adds `dal4requoter`/`dbo4requoter`;
  **(b)** FillLess owns the profile and requoter only orchestrates the canonical
  modules; **(c)** the profile is virtual, composed on read from the module records
  plus the FillLess view. This is a genuine design fork for the human to decide.
  Until it is resolved, this Feature scopes **only** the orchestration of the three
  canonical-module facades; a profile-store REQ (and where the policy-level cover and
  vehicle-usage fields live) is deliberately deferred.

## Rehearse Integration

`_tests/` stubs are scaffolded at planning time. These ACs are exercised by the
**real-stack e2e harness** (sneat-go on Firebase Auth + Firestore emulators, per the
eventus/rsvp-express recipe) — boot the server with the requoter module registered,
seed a member + space, POST `/v0/requoter/onboard`, and assert the records appear
under each module's `/spaces/{spaceID}/ext/<module>/...` path. The
`partial-failure-is-reported` AC is exercised by forcing one facade call to fail.

---
*This document follows the https://specscore.md/feature-specification*
