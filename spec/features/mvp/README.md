---
format: https://specscore.md/feature-specification
status: Approved
---

# Feature: ReQuoter MVP — User-Owned Space Storage End-to-End

> [SpecScore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/mvp?op=request-change) |
**Status:** Approved
**Source Ideas:** —

## Summary

End-to-end MVP that integrates three Sneat base blocks through ReQuoter onboarding: FillLess (DRY — one reusable profile), OpenVaultDB (users own their data, no lock-in), and per-space multi-storage-engine support via the one sneat.app store (DALGO). At onboarding the user chooses where the space's data lives — Sneat cloud (default) or their own OpenVaultDB — and every record the flow creates (car as an Assetus asset, drivers/family as contactus people, the current insurance contract as a Calendarius event, and the FillLess/ReQuoter profile) is written to and read from the chosen store identically. Sneat connects as one OpenVaultDB application with one grant per space. Realizes the approved sneat-co/backstage idea filless-openvaultdb. Delivered in **two phases**: **Phase 1** ships the FillLess DRY flow end-to-end on the existing Sneat **Firestore** cloud store (no storage choice yet); **Phase 2** enables the user-owned **OpenVaultDB** option behind the same store seam. See **Delivery phases** in `## Behavior`.

## Problem

ReQuoter's three foundational bets only pay off **together**: FillLess's DRY principle (enter your details once), OpenVaultDB's promise that you own your data with no lock-in, and the platform's ability to keep a whole space's data in whichever storage engine the user trusts. Specified in isolation, each is just a capability — a user never actually experiences *"I entered my details once, into storage I own, and ReQuoter used them."* This Feature is the **end-to-end slice** that makes the three real on one concrete flow — ReQuoter onboarding — so the *integration* (not just the parts) is demonstrated, testable, and shippable. It realizes the approved sneat-co/backstage idea **filless-openvaultdb** (User-Owned Space Storage) and weaves together the existing requoter Features it depends on ([`onboarding-wizard-flow`](../onboarding-wizard-flow/README.md), [`profile-data-model`](../profile-data-model/README.md), [`assetus-car-integration`](../assetus-car-integration/README.md), [`driver-block`](../driver-block/README.md), [`profile-autofill-review`](../profile-autofill-review/README.md)) plus the broader ideas [[ai-form-autofill]] and [[profile-onboarding-wizard]].

## Behavior

The end-to-end flow is: choose a storage engine for the space (once) → every module persists through the one sneat.app store backed by that engine → onboarding creates the space's records in it → ReQuoter reads them back identically and reuses the FillLess profile without re-asking.

### Delivery phases

This MVP ships in **two phases**. Both are end-to-end and independently shippable; the storage seam is built in Phase 1 so Phase 2 is **additive, not a rewrite**.

- **Phase 1 — Sneat cloud (Firestore), DRY end-to-end.** Every module persists through the one sneat.app store / DALGO seam against the existing Sneat **Firestore** engine — the same store all modules use today. Onboarding creates the space's records (the `Assetus` car, `contactus` people, the `Calendarius` insurance event, and the FillLess/ReQuoter profile), ReQuoter reads them back, and the consented FillLess view delivers the DRY "enter once, reuse" payoff. There is **no storage choice yet** — the space is always cloud-backed. Realizes REQs `cloud-default`, `store-engine-abstraction`, `onboarding-records-to-selected-store`, `dry-profile-reuse`.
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

### Onboarding creates the space's records in the selected store

#### REQ: onboarding-records-to-selected-store

**[P1; extended in P2]** Completing ReQuoter onboarding MUST create, in the **selected** store: the **car** as an `Assetus` asset, the **drivers/family** as `contactus` people, the **current insurance contract** as a `Calendarius` event, and the **FillLess/ReQuoter profile**. The Calendarius event MUST be created through `Calendarius`'s own endpoints or facade methods (the exact API path is Calendarius's concern), not a ReQuoter-local fallback record. None of these records MUST be written to any store other than the space's selected one.

#### REQ: read-parity-across-engines

**[P2]** Reading those records back to drive the provider quote handoff MUST produce **identical** results regardless of the selected engine. ReQuoter behavior MUST NOT depend on which engine backs the space.

### DRY: enter once, reuse (FillLess)

#### REQ: dry-profile-reuse

**[P1]** ReQuoter MUST obtain drivers, vehicle and address from the **consented FillLess view** rather than re-collecting them. Data entered once during onboarding MUST NOT be re-requested from the user to prepare a provider handoff.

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
Then a car `Assetus` asset, the driver/family `contactus` people, a `Calendarius` event for the current insurance contract, and the FillLess/ReQuoter profile all exist in store E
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

## Open Questions

None at this time.

## Rehearse Integration

Rehearse stubs are deferred. The ACs are testable in principle (store-selection recorded before record creation, cloud default, engine-agnostic persistence, single grant, records-in-selected-store, cross-engine read parity, enter-once reuse), but the implementation surfaces (the sneat.app store engine abstraction, the OpenVaultDB/InGitDB adapter, and the Calendarius/Assetus/contactus write paths from onboarding) do not exist yet. Stubs will be scaffolded during planning/implementation. No `_tests/` stubs are created at specify time.

---
*This document follows the https://specscore.md/feature-specification*
