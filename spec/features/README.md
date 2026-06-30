---
format: https://specscore.md/features-index-specification
---

# Features

Feature specifications for this project.

ReQuoter is the **car-insurance vertical of [FillLess](https://github.com/sneat-co/backstage/blob/main/spec/ideas/filless.md)** (see [`../README.md`](../README.md)). The features below split into two layers: the **FillLess-generic platform** — `form-reader`, `mapping-resolver-cache`, `profile-autofill-review`, `observe-and-learn`, `extension-auth-profile-api`, and the reusable `profile-data-model` — and the **car-insurance niche** built on it — `driver-block`, `assetus-car-integration`, `onboarding-wizard-flow`, and the cover/insurer specifics. The generic layer is expected to migrate into FillLess as it becomes its own platform.

## Index

| Feature | Status | Description |
|---------|--------|-------------|
| [form-reader](form-reader/README.md) | In Review | Detect insurer forms, serialize fields to metadata (no values), compute a stable form fingerprint. |
| [mapping-resolver-cache](mapping-resolver-cache/README.md) | In Review | Resolve schema-key to form-field mappings via a hosted LLM on cache miss, store in a shared fingerprint-keyed cache with candidate/verified trust states and override merge. |
| [profile-autofill-review](profile-autofill-review/README.md) | Approved | Fetch profile values, apply a mapping to the live DOM (framework-safe), and present a review-before-submit UX with a fill report. |
| [observe-and-learn](observe-and-learn/README.md) | In Review | With consent, capture what the user types into unmapped fields: route values to the profile and selector-to-key associations to the mapping cache. |
| [extension-auth-profile-api](extension-auth-profile-api/README.md) | In Review | Authenticate the extension against Sneat/Firebase and expose a Profile API returning profile values plus the schema key list. |
| [profile-data-model](profile-data-model/README.md) | Approved | The shared contract schema the wizard writes and autofill reads: Profile aggregate, Driver (primary flag, NCB, convictions), Address with per-driver override, vehicle reference, cover basics. |
| [onboarding-wizard-flow](onboarding-wizard-flow/README.md) | Approved | Stepped Car->Drivers->Address->review flow with per-step autosave, resume, and a completion redirect to the profile details page. |
| [driver-block](driver-block/README.md) | Approved | Manage drivers as a single list: add/remove, switch primary, support a non-driving proposer, and per-driver licence/occupation/NCB/convictions. |
| [assetus-car-integration](assetus-car-integration/README.md) | Approved | Select or create a car via Assetus (owned or prospective), store a reference plus display cache, convert prospective to owned, and suppress reminders for prospective cars. |
| [mvp](mvp/README.md) | Approved | End-to-end MVP that integrates three Sneat base blocks through ReQuoter onboarding: FillLess (DRY — one reusable profile), OpenVaultDB (users own their data, no lock-in), and per-space multi-storage-engine support via the one sneat.app store (DALGO). At onboarding the user chooses where the space's data lives — Sneat cloud (default) or their own OpenVaultDB — and every record the flow creates (car as an Assetus asset, drivers/family as contactus people, the current insurance contract as a Calendarius event, and the FillLess/ReQuoter profile) is written to and read from the chosen store identically. Sneat connects as one OpenVaultDB application with one grant per space. Realizes the approved sneat-co/backstage idea filless-openvaultdb. |
| [requoter-backend](requoter-backend/README.md) | In Review | Thin Sneat-Go module exposing one authenticated, space-scoped onboarding endpoint that orchestrates the canonical module facades to create a quote-ready profile in a single call. |

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/features-index-specification*
