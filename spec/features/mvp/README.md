---
format: https://specscore.md/feature-specification
status: Approved
---

# Feature: ReQuoter MVP — User-Owned Space Storage End-to-End

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=request-change) |
**Status:** Approved
**Source Ideas:** —

## Summary

End-to-end MVP that integrates three Sneat base blocks through ReQuoter onboarding: FillLess (DRY — one reusable profile), OpenVaultDB (users own their data, no lock-in), and per-space multi-storage-engine support via the one sneat.app store (DALGO). At onboarding the user chooses where the space's data lives — Sneat cloud (default) or their own OpenVaultDB — and every record the flow creates (car as an Assetus asset, drivers/family as contactus people, the current insurance contract as an Assetus insurance document with a linked Calendarius renewal happening, and the FillLess/ReQuoter profile) is written to and read from the chosen store identically. Sneat connects as one OpenVaultDB application with one grant per space. Realizes the approved sneat-co/backstage idea filless-openvaultdb. Delivered in **two phases**: **Phase 1** ships the FillLess DRY flow end-to-end on the existing Sneat **Firestore** cloud store (no storage choice yet); **Phase 2** enables the user-owned **OpenVaultDB** option behind the same store seam. See **Delivery phases** in `## Behavior`.

## Problem

ReQuoter's three foundational bets only pay off **together**: FillLess's DRY principle (enter your details once), OpenVaultDB's promise that you own your data with no lock-in, and the platform's ability to keep a whole space's data in whichever storage engine the user trusts. Specified in isolation, each is just a capability — a user never actually experiences *"I entered my details once, into storage I own, and ReQuoter used them."* This Feature is the **end-to-end slice** that makes the three real on one concrete flow — ReQuoter onboarding — so the *integration* (not just the parts) is demonstrated, testable, and shippable. It realizes the approved sneat-co/backstage idea **filless-openvaultdb** (User-Owned Space Storage) and weaves together the existing requoter Features it depends on ([`onboarding-wizard-flow`](../onboarding-wizard-flow/README.md), [`profile-data-model`](../profile-data-model/README.md), [`assetus-car-integration`](../assetus-car-integration/README.md), [`driver-block`](../driver-block/README.md), [`profile-autofill-review`](../profile-autofill-review/README.md)) plus the broader ideas [[ai-form-autofill]] and [[profile-onboarding-wizard]].

## Behavior

The end-to-end flow is: choose a storage engine for the space (once) → every module persists through the one sneat.app store backed by that engine → onboarding creates the space's records in it → ReQuoter reads them back identically and reuses the FillLess profile without re-asking.

### Delivery phases

This MVP ships in **two phases**. Both are end-to-end and independently shippable; the storage seam is built in Phase 1 so Phase 2 is **additive, not a rewrite**.

- **Phase 1 — Sneat cloud (Firestore), DRY end-to-end.** Every module persists through the one sneat.app store / DALGO seam against the existing Sneat **Firestore** engine — the same store all modules use today. Onboarding creates the space's records (the `Assetus` car, `contactus` people, the `Calendarius` insurance event, and the FillLess/ReQuoter profile), ReQuoter reads them back, and the consented FillLess view delivers the DRY "enter once, reuse" payoff. There is **no storage choice yet** — the space is always cloud-backed. Realizes REQs `cloud-default`, `store-engine-abstraction`, `onboarding-records-to-selected-store`, `dry-profile-reuse`, `reuse-existing-space-records`, `ux-standards-compliance`.
- **Phase 2 — Enable OpenVaultDB (user-owned storage).** Adds the user-facing storage choice and a **minimal InGitDB-backed OpenVaultDB engine** behind the same store seam, so a space can live in the user's own vault. Sneat connects as one OpenVaultDB application with one Connect grant per space, and read behavior is identical to cloud. Realizes REQs `choose-storage-engine`, `single-grant-per-space`, `read-parity-across-engines`, and extends `onboarding-records-to-selected-store` to the OpenVaultDB store.

Each REQ below is tagged **[P1]** or **[P2]**. Phase 1 proves the FillLess DRY integration *on the storage seam* without OpenVaultDB; Phase 2 lights up user-owned storage *on that same seam*. This restores the cloud-first / OpenVaultDB-fast-follow sequencing from the backstage idea `filless-openvaultdb` (superseding the earlier "OpenVaultDB delivered inside a single MVP" scope note) — the seam built and exercised in Phase 1 is what keeps Phase 2 honest and small.

### Storage-engine choice is made once, per space

#### REQ: choose-storage-engine

**[P2]** During ReQuoter onboarding, **before any space record is created**, the user MUST be offered a choice of where this space's data lives: the **Sneat.app cloud** (default) or **their own OpenVaultDB**. The chosen engine is recorded on the space and applies to the **whole space** (every module), not per module.

#### REQ: cloud-default

**[P1]** If the user does not change the storage engine, the space MUST default to the **Sneat.app cloud** engine, and the choice MUST never block completing onboarding — a user who ignores it gets a working, cloud-backed space.

### One sneat.app store over many engines

#### REQ: store-engine-abstraction

**[P1]** Every module that participates in the flow (`Assetus`, `contactus`, `Calendarius`, FillLess, ReQuoter) MUST read and write through the one **sneat.app store** (DALGO underneath). The space's selected engine backs all of them, and no module MUST contain an engine-specific (Firestore-vs-OpenVaultDB) code path — the engine is a property of the space, transparent to modules.

#### REQ: single-grant-per-space

**[P2]** When OpenVaultDB is the selected engine, Sneat MUST connect as a **single OpenVaultDB application holding exactly one Connect grant** for the space's namespace; all modules operate within that one grant. The system MUST NOT request a separate per-module or per-product vault grant.

### Integration points (module facades)

Onboarding writes through each canonical module's **own backend facade**, never a ReQuoter-local table. ReQuoter is a frontend extension, so the seam is three-layered: **requoter onboarding (frontend) → Sneat Go backend endpoint → `facade4<module>` call → DALGO store**. The space's storage-engine choice (Phase 2) sits at the **DALGO layer, below these facades** — which is why the facade wiring built in Phase 1 is unchanged by Phase 2 (only the engine DALGO targets differs).

| Record | Module | Backend facade (`<module>/backend/facade4<module>`) |
|---|---|---|
| Car | `Assetus` | `CreateAsset` (+ `AddVehicleRecord` for the vehicle detail) |
| Driver / family person | `contactus` | `CreateContact` / `CreateMember` |
| Current insurance contract (Assetus doc + renewal) | `Assetus` + `Calendarius` | Assetus document-add + `CreateHappening` |
| FillLess / ReQuoter profile | FillLess | FillLess profile write; consented view for reads |

Each module owns its endpoint path and internal persistence; ReQuoter depends only on these facade entry points and the module's DTO contract. The insurance contract is modelled as an **Assetus insurance document** on the car (reusing Assetus's `standardDocTypesByID.insurance` / `IAssetDocumentExtra`) **with a linked `Calendarius` renewal happening** created via `CreateHappening` for the policy renewal date.

### Onboarding creates the space's records in the selected store

#### REQ: onboarding-records-to-selected-store

**[P1; extended in P2]** Completing ReQuoter onboarding MUST create, in the **selected** store: the **car** as an `Assetus` asset, the **drivers/family** as `contactus` people, the **current insurance contract** as an **Assetus insurance document on the car** with a **linked `Calendarius` renewal happening**, and the **FillLess/ReQuoter profile**. Each record MUST be created through its owning module's **backend facade** per the *Integration points* table (`facade4assetus.CreateAsset`/`AddVehicleRecord` + the Assetus document-add facade, `facade4contactus.CreateContact`/`CreateMember`, `facade4calendarius.CreateHappening`) — never a ReQuoter-local fallback record. Each module's own endpoint and persistence path remain that module's concern. None of these records MUST be written to any store other than the space's selected one.

#### REQ: read-parity-across-engines

**[P2]** Reading those records back to drive the provider quote handoff MUST produce **identical** results regardless of the selected engine. ReQuoter behavior MUST NOT depend on which engine backs the space.

### DRY: enter once, reuse (FillLess)

#### REQ: dry-profile-reuse

**[P1]** ReQuoter MUST obtain drivers, vehicle and address from the **consented FillLess view** rather than re-collecting them. Data entered once during onboarding MUST NOT be re-requested from the user to prepare a provider handoff.

#### REQ: reuse-existing-space-records

**[P1]** When the space **already has** matching ecosystem records — an `Assetus` car, `contactus` people — onboarding MUST reuse them (reference the existing asset/contact) rather than creating duplicates. DRY applies across the whole Sneat ecosystem, not just within a single ReQuoter session: a returning user with an existing space sees their car and family pre-filled; only genuinely new facts are collected.

### Standards & UX compliance

#### REQ: ux-standards-compliance

**[P1]** All onboarding UI introduced or changed by this MVP — including the Phase 2 storage-choice step — MUST follow the Sneat platform standards rather than bespoke UX:

- **[Sneat frontend-ux standards](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/README.md)** — in particular [`forms.md`](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/forms.md) (the storage-choice and onboarding steps are forms), [`states.md`](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/states.md) (loading/empty/error states for the facade calls), and [`flows.md`](https://github.com/sneat-co/sneat-specs/blob/main/standards/frontend-ux/flows.md) (every step has an entry → action → exit; no orphaned screens).
- **[Sneat extension standards](https://github.com/sneat-co/sneat-libs/blob/main/docs/extension-standards/frontend-apps.md)** — extension app wiring and conventions.

The storage-choice step MUST present as a standard Sneat form control (not a custom widget), and MUST surface facade-call failures through the standard error/loading states, not silent failure.

## Dependencies

- onboarding-wizard-flow
- profile-data-model
- assetus-car-integration
- driver-block
- profile-autofill-review

## Acceptance Criteria

### AC: storage-engine-offered-at-onboarding

**[P2]**
Scenario: User picks where the space lives
Given a user starting ReQuoter onboarding for a new space
When they reach the storage step
Then they are offered "Sneat cloud" (preselected as default) and "My OpenVaultDB"
And the selected engine is recorded on the space before any record is created

### AC: cloud-is-default

**[P1]**
Scenario: Defaulting to cloud
Given a user who completes onboarding without changing the storage engine
When the space is created
Then the space's storage engine is Sneat cloud
And onboarding completes without the storage choice ever blocking it

### AC: modules-persist-through-one-store

**[P1]** (E = Firestore cloud in Phase 1; any engine in Phase 2)
Scenario: Engine-agnostic persistence
Given a space whose storage engine is set to E
When `Assetus`, `contactus`, `Calendarius`, FillLess or ReQuoter reads or writes a record
Then the operation goes through the sneat.app store against engine E
And no module executes an engine-specific (Firestore-vs-OpenVaultDB) code path

### AC: one-grant-per-space

**[P2]**
Scenario: Single OpenVaultDB grant for the whole space
Given a user selects "My OpenVaultDB" during onboarding
When the space connects to the vault
Then Sneat obtains exactly one OpenVaultDB Connect grant for the space's namespace
And every module operates within that one grant, with no additional per-module grant

### AC: records-land-in-the-selected-store

**[P1; extended in P2]** (E = cloud in Phase 1; cloud or OpenVaultDB in Phase 2)
Scenario: Onboarding writes only to the chosen store
Given a user selected storage engine E and completes onboarding
When the flow finishes
Then a car `Assetus` asset with its insurance document, the driver/family `contactus` people, a linked `Calendarius` renewal happening, and the FillLess/ReQuoter profile all exist in store E
And none of those records exist in any other store

### AC: read-parity-across-engines

**[P2]**
Scenario: Same result on cloud and on OpenVaultDB
Given the identical onboarding completed once with engine = cloud and once with engine = OpenVaultDB
When ReQuoter reads the profile to prepare a provider quote handoff
Then the prepared handoff data is identical in both cases

### AC: enter-once-reuse-for-handoff

**[P1]**
Scenario: No re-typing for the provider handoff
Given a completed profile in the space
When ReQuoter prepares a provider handoff
Then it reads drivers, vehicle and address from the consented FillLess view
And the user is not asked to re-enter any of them

### AC: ux-follows-sneat-standards

**[P1]**
Scenario: Onboarding UI uses standard Sneat form + state patterns
Given the onboarding flow (including the Phase 2 storage-choice step)
When a step renders, or a module facade call is in-flight or fails
Then inputs use standard Sneat form controls per `forms.md`
And in-flight/failure states use the standard loading/error states per `states.md`
And each step has a defined entry and exit per `flows.md` (no orphaned screen)

### AC: e2e-new-user-cold-start

**[P1]**
Scenario: Brand-new Sneat user completes onboarding end-to-end
Given a brand-new user with no Sneat space, run against the sneat-go backend on Firebase Auth + Firestore emulators
When they sign up, a family space is created, and they complete ReQuoter onboarding
Then a new `Assetus` car with its insurance document, `contactus` people, a linked `Calendarius` renewal happening, and the FillLess/ReQuoter profile are created via the module facades
And all records exist in the space's selected store (Firestore emulator in Phase 1)

### AC: e2e-existing-user-reuses-space-data

**[P1]**
Scenario: Returning user with an existing space reuses car and members
Given an existing user whose space already has an `Assetus` car and `contactus` members, run against the sneat-go backend on the emulators
When they start ReQuoter onboarding
Then the existing car and members are pre-filled from the space, not re-collected
And onboarding references the existing `Assetus` asset and `contactus` people instead of creating duplicates
And only genuinely new facts (e.g. current insurance contract) are created

## Open Questions

None at this time.

## Rehearse Integration

**E2E runs against the real stack: the `sneat-go` backend on Firebase Auth + Firestore emulators** — not mocks. This mirrors the proven eventus / rsvp-express harness (boot `sneat-go` via root `main.go`/`sneatmain.Main` so the extension's `/v0/api4*` routes register; emulators via `firebase emulators:start --only auth,firestore --project demo-*`; seed by minting an emulator token → `init_user_record` → `create_space`, then drive the module endpoints) and the same-origin SPA pattern in `gameboard/frontend/apps/gameboard-app-e2e`. In **Phase 1 the Firestore emulator *is* the "Sneat cloud" store**, so the cloud-path ACs are exercised for real; the facade write paths (`facade4assetus`, `facade4contactus`, `facade4calendarius.CreateHappening`) are called through the backend, not stubbed.

Two e2e journeys are required (see ACs `e2e-new-user-cold-start` and `e2e-existing-user-reuses-space-data`):

1. **New user, cold start** — no existing space; onboarding creates space + car (+ insurance document) + members + linked renewal happening + profile via the facades, all landing in the Firestore emulator.
2. **Existing user with populated space** — space already has an `Assetus` car and `contactus` members; onboarding reuses them (no duplicates) and only creates genuinely new facts.

Phase 2 adds a third axis: re-run both journeys with the storage engine set to a local **OpenVaultDB/InGitDB** vault and assert read parity against the Firestore-emulator run. `_tests/` stubs are scaffolded during planning (one per AC); no stubs are written at specify time. The store-engine abstraction and OpenVaultDB/InGitDB adapter do not exist yet and are built in their respective phases.

---
*This document follows the https://specscore.md/feature-specification*
