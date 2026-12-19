---
format: https://specscore.org/idea-specification
status: Specified
---

# Idea: Profile onboarding wizard (insurer-form data)

**Status:** Specified
**Date:** 2026-06-30
**Owner:** alex
**Promotes To:** assetus-car-integration, driver-block, onboarding-wizard-flow, profile-data-model
**Supersedes:** —
**Related Ideas:** —

## Problem Statement

How might we let a ReQuoter user build, in one guided pass, a reusable profile complete enough to auto-fill a car-insurance quote — without it feeling like filling the very forms we're trying to save them from?

## Context

ReQuoter's promise is "enter your details once." That profile is the input the
autofill extension consumes ([[ai-form-autofill]] and its Features —
`extension-auth-profile-api`, `mapping-resolver-cache`, …). But today the
`libs/extensions/requoter/contract` library has **no profile data model** — only
template leftovers (`list`, `requoter-team`). So this wizard is not just UI: it
**defines the profile schema** that lives in `contract` and that autofill reads.
Wizard writes the profile; autofill reads it; both share one definition.

The product is car-first, so the first profile must be complete enough for a car
quote. The challenge: collecting that much data without recreating the very form
fatigue we exist to remove.

This profile is the **car-insurance niche of the [Formius](https://github.com/sneat-co/backstage/blob/main/spec/ideas/formius.md) reusable profile** — Formius's DRY-for-life promise of "enter once, reuse everywhere" applied to the insurance vertical. The reusable shape (`profile-data-model`) and the wizard mechanics are Formius-generic; the car-specific blocks (driver licence/NCB/convictions, cover basics, the Assetus car link) are the niche. Consistent with Formius's compose-don't-duplicate principle, facts that the canonical Sneat modules already own — the car (`Assetus`), people (`contactus`) — are **referenced/read**, not forked, and the profile is the consented Formius view over them plus the insurance-specific fields nothing else holds. (Concept: `~/projects/sneat-co/backstage/spec/ideas/formius.md`.)

ReQuoter is also one module in the **Sneat ecosystem**, where **Assetus** is the
shared per-Space asset registry (`/spaces/{spaceID}/ext/assetus/...`) and a car
is an Assetus asset. The ecosystem discipline is "read, don't fork" — modules
read each other's models rather than duplicating them (see the Surpriseless
brief at `~/projects/sneat-co/backstage/spec/ideas/surpriseless.md`, the
forward-looking financial layer that reads Assetus assets to forecast
insurance/service/tax costs). So the wizard's Car step should let the user pick a
car they already hold in Assetus, and when they add a new one, offer to save it
to Assetus so the same car powers sneat.app reminders and budgeting — ReQuoter
referencing the asset, never copying it.

## Recommended Direction

A guided, **autosaving, multi-step wizard** that builds a reusable profile around
a clean data model:

- **One Vehicle, via Assetus — owned or prospective.** Users don't only quote
  cars they own; they also shop quotes for a car they're **thinking of buying**.
  So the Car step asks whether this is a car they **own** or are **considering**:
  - **Owned** → select an existing Assetus asset or create one (consented), which
    drives sneat.app reminders (service, insurance renewals, tax) and Surpriseless
    budgeting.
  - **Prospective** → stored in Assetus too, but flagged **non-owned /
    prospective** so it does **not** generate ownership reminders; it can later
    **convert to owned** (Assetus "purchased" lifecycle) and is a natural
    Surpriseless "what-if I buy this" item.

  Either way there is one car model (read-don't-fork): the profile stores a
  **reference** to the asset id + a lightweight **display cache** (reg/make/model,
  re-read live). **Vehicle identity** (reg, make, model, year) lives in Assetus's
  typed metadata; **insurance-usage** (annual mileage, class of use, parking,
  modifications) lives on the ReQuoter side. **v1 integrates with Assetus**
  (Specified; read contract + create APIs); representing the non-owned/prospective
  status may need an Assetus change request (see assumptions). Single-car in v1.
- **Drivers[1..N] as a single block.** Every driver is an entry in one list,
  each carrying personal details, licence, occupation, **own NCB years**, and
  optional convictions/penalty points. Exactly one driver is flagged **primary**,
  switchable. The account holder (**proposer**) is normally the primary driver,
  but a **non-driving proposer** is supported: the proposer's identity/contact
  lives on the profile, and whether they also appear in the Drivers list is
  explicit. No separate "you" vs "additional drivers" structure.
- **Residence address** — one policyholder address by default, with an optional
  **per-driver override** for a named driver who lives elsewhere.
- **Cover basics** — the cover **start date** is policy-level; **NCB** is
  per-driver (above).

Flow order: **Car → Drivers (add 1-N, switch primary) → Address → review**.
Car-first gives an activation hook; the unified driver block follows. Each step
**autosaves** to the backend so the user can leave and resume on any device. v1
is **manual entry** (reg/Eircode are plain fields, but the model leaves room to
enrich with lookups later). First driver + one car + address are essential;
additional drivers and convictions are optional "add more" steps.

The schema is defined once in `contract` so the autofill Features read the same
types. Per Sneat UX standards, a completed wizard redirects to the profile
**details** page (using the returned id, `replaceUrl`).

## Alternatives Considered

- **Personal-details-first, with separate "additional drivers"** (the original
  sketch) — lost: it duplicates licence/occupation/conviction structure across
  "you" and "drivers." Modeling all drivers as one switchable-primary block is
  simpler and matches how quotes actually work (the proposer is a driver).
- **One long single-page form** — lost: high abandonment, weak autosave story,
  punishing on a 6+ section profile.
- **Save only at the end** — lost: losing progress on a long flow kills
  completion; autosave per step is the point.
- **Reg/Eircode/3rd-party lookups in v1** — deferred: adds a paid data
  dependency and integration risk before the core flow is proven. Manual first,
  enrich later.
- **A ReQuoter-local car with no Assetus link** — lost: it duplicates the car
  across modules, breaks the ecosystem's read-contract discipline (Surpriseless
  and reminders could no longer see it), and forfeits the flywheel where one car
  powers insurance, reminders, and budgeting. (Kept only as a fallback when
  Assetus is unavailable.)

## MVP Scope

A working, autosaving wizard that captures a **car-quote-ready profile**: one
vehicle (owned or prospective, via Assetus), at least one driver (the primary)
with personal details + licence + occupation, and a residence address — with
resume support and the profile persisted via a new `contract` schema. Additional
drivers and convictions are optional add-more steps. Timeboxed to the single job: "build a reusable profile
good enough to fill a car quote," nothing product-specific beyond car.

## Not Doing (and Why)

- Multiple vehicles — single car in v1; multi-vehicle deferred until the model proves out.
- Reg/Eircode/third-party lookups — manual entry first; enrichment is a later, separable step.
- Non-car product fields (home, travel, pet) — car-first; the schema stays extensible.
- Submitting to insurers / retrieving quotes — that is the autofill extension's job, not the wizard's.
- Document upload (licence/ID scans) — deferred; out of scope for the data-entry MVP.
- Re-implementing asset lifecycle (editing/retiring assets, service history) — that is Assetus's job; the wizard reads/links and offers a consented create, nothing more.
- Generating ownership reminders for prospective cars — a car the user is only considering must NOT trigger service/insurance/tax reminders or budgeting until it converts to owned.

## Key Assumptions to Validate

| Tier | Assumption | How to validate |
|------|------------|-----------------|
| Must-be-true | The fields we collect map onto what real car-insurer forms ask. | Cross-check the schema against the AXA/AA mocks and real captured forms; gap-analyze. |
| Must-be-true | Modeling all drivers (incl. the proposer) as one list with a switchable primary cleanly represents real quotes. | Walk 2–3 real quote journeys (sole driver, named driver, multi-driver) against the model. |
| Should-be-true | Users will finish a multi-step wizard if each step is short and progress autosaves. | Pilot completion-rate with autosave + resume; watch drop-off per step. |
| Should-be-true | Manual entry (no reg lookup) is acceptable in v1 without killing activation. | Measure time-to-complete the Car step manually; compare to a lookup prototype later. |
| Must-be-true | Assetus (Specified, with a read contract + create APIs) is deployed and reachable from ReQuoter, and its typed metadata can carry Vehicle identity (reg/make/model/year). | Confirm Assetus runtime availability + the Vehicle metadata shape before building the Car step; keep a ReQuoter-local fallback only for outages. |
| Must-be-true | Assetus can represent a **non-owned / prospective** car (one the user is considering) without firing ownership reminders, and can later convert it to owned. | Confirm whether Assetus's status model supports this; if not, raise a change request to Assetus, or keep prospective cars ReQuoter-local until purchase as an interim. |
| Should-be-true | Users will opt in to saving a new car to Assetus once told it powers reminders + budgeting. | Pilot the "add to your Sneat assets?" prompt; measure opt-in rate. |
| Might-be-true | Collecting convictions/penalty points in onboarding is tolerable, not a deterrent. | Keep it optional; measure skip rate and any drop-off at that step. |

## SpecScore Integration

- **New Features this would create (TBD at specify time):**
  - `profile-data-model` — the `contract` schema: Vehicle, Driver (with primary flag), Address, Conviction
  - `onboarding-wizard-flow` — stepped UI, autosave, resume, completion redirect
  - `driver-block` — add/remove drivers, switch primary, per-driver licence/occupation/convictions
  - `assetus-car-integration` — select/create an owned Assetus car or register a non-owned/prospective one; convert prospective→owned; profile references the asset
- **Existing Features affected:** the [[ai-form-autofill]] Features
  (`extension-auth-profile-api`, `mapping-resolver-cache`, `profile-autofill-review`)
  consume the profile schema this Idea defines — they depend on this data model.
  Cross-ecosystem: the Car step **reads/creates Assetus assets**, which in turn
  feeds the Surpriseless flywheel (assets → insurance/service/tax events).
- **Dependencies:** Sneat app shell (auth, spaces, UI); `libs/extensions/requoter/contract`;
  **Assetus** (v1 dependency — read a Space's car assets + consented create; ReQuoter-local fallback only for runtime outages).

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/idea-specification*
