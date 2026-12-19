---
format: https://specscore.org/features-index-specification
---

# Features

Feature specifications for this project.

ReQuoter is the **car-insurance vertical of [Formius](https://github.com/sneat-co/backstage/blob/main/spec/ideas/formius.md)** (see [`../README.md`](../README.md)). The features below split into two layers: the **Formius-generic platform** — `form-reader`, `mapping-resolver-cache`, `profile-autofill-review`, `observe-and-learn`, `extension-auth-profile-api`, and the reusable `profile-data-model` — and the **car-insurance niche** built on it — `driver-block`, `assetus-car-integration`, `onboarding-wizard-flow`, and the cover/insurer specifics. The generic layer is expected to migrate into Formius as it becomes its own platform.

## Index

| Feature | Status | Description |
|---------|--------|-------------|
| [Form reader & field serializer](form-reader/README.md) | In Review | Detect insurer forms, serialize fields to metadata (no values), compute a stable form fingerprint. |
| [Mapping resolver & shared cache](mapping-resolver-cache/README.md) | In Review | Resolve schema-key to form-field mappings via a hosted LLM on cache miss, store in a shared fingerprint-keyed cache with candidate/verified trust states and override merge. |
| [Profile autofill & review-and-submit](profile-autofill-review/README.md) | Approved | Fetch profile values, apply a mapping to the live DOM (framework-safe), and present a review-before-submit UX with a fill report. |
| [Observe & learn from manual fills](observe-and-learn/README.md) | In Review | With consent, capture what the user types into unmapped fields: route values to the profile and selector-to-key associations to the mapping cache. |
| [Extension auth & profile API](extension-auth-profile-api/README.md) | In Review | Authenticate the extension against Sneat/Firebase and expose a Profile API returning profile values plus the schema key list. |
| [Profile data model (contract schema)](profile-data-model/README.md) | Approved | The shared contract schema the wizard writes and autofill reads: many Profiles per Space, each with a proposer (linking to a driver when they drive), a drivers list (primary flag, NCB, convictions), an address with per-driver override, a vehicle reference, and a policy-level cover start date. |
| [Onboarding (single-form MVP)](onboarding-wizard-flow/README.md) | Approved | Simplified **single-form** onboarding for the MVP: one page collecting Car, Drivers, Address, and Cover, submitted in a single call to the requoter-backend onboard endpoint to create the quote-ready profile, then redirecting to the profile details page. Runs both standalone and embedded in the main Sneat app. The stepped Car→Drivers→Address→Review wizard (per-step autosave + resume) is **deferred** as a post-MVP enhancement. |
| [Driver block](driver-block/README.md) | Approved | Manage drivers as a single list: add/remove, switch primary, support a non-driving proposer, and per-driver licence/occupation/NCB/convictions. |
| [Assetus car integration](assetus-car-integration/README.md) | Approved | Select or create a car via Assetus (owned or prospective), store a reference plus display cache, convert prospective to owned, and suppress reminders for prospective cars. |
| [ReQuoter MVP — User-Owned Space Storage End-to-End](mvp/README.md) | Approved | End-to-end MVP that integrates three Sneat base blocks through ReQuoter onboarding: Formius (DRY — one reusable profile), OpenVaultDB (users own their data, no lock-in), and per-space multi-storage-engine support via the one sneat.app store (DALGO). At onboarding the user chooses where the space's data lives — Sneat cloud (default) or their own OpenVaultDB — and every record the flow creates (car as an Assetus asset, drivers/family as contactus people, the current insurance contract as an Assetus insurance document with a linked Calendarius renewal happening, and the Formius/ReQuoter profile) is written to and read from the chosen store identically. Sneat connects as one OpenVaultDB application with one grant per space. Realizes the approved sneat-co/backstage idea formius-openvaultdb. Delivered in **two phases**: **Phase 1** ships the Formius DRY flow end-to-end on the existing Sneat **Firestore** cloud store (no storage choice yet); **Phase 2** enables the user-owned **OpenVaultDB** option behind the same store seam. See **Delivery phases** in `## Behavior`. |
| [ReQuoter backend orchestration endpoint](requoter-backend/README.md) | Approved | Thin Sneat-Go module exposing one authenticated, space-scoped onboarding endpoint that orchestrates the canonical module facades to create a quote-ready profile in a single call. |

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/features-index-specification*
