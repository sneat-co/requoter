---
format: https://specscore.org/idea-specification
status: Specifying
---

# Idea: AI-assisted insurance form autofill (browser extension)

**Status:** Specifying
**Date:** 2026-06-30
**Owner:** alex
**Promotes To:** extension-auth-profile-api, form-reader, mapping-resolver-cache, observe-and-learn, profile-autofill-review
**Supersedes:** —
**Related Ideas:** —

## Problem Statement

How might we let a ReQuoter user fill any insurer's form from their stored profile in seconds, without ever exposing their personal data to an AI model?

## Context

ReQuoter's promise is "enter your details once, never fill the same insurance
form again." Delivering that on third-party insurer websites needs a browser
extension that reads an insurer's form, maps the user's stored profile onto the
right fields, fills them, lets the user review, and lets the user submit.

The hard part is **field mapping** — every insurer's form is structured
differently. We use a hosted LLM to map the user's data *schema* to the form's
fields, while keeping personal data (PII) out of the model entirely.

**This autofill engine is the [Formius](https://github.com/sneat-co/backstage/blob/main/spec/ideas/formius.md) browser-extension layer, realized first for the car-insurance niche.** Nothing about form-reading, schema-key↔field mapping, the shared mapping cache, observe-and-learn, or the extension auth + Profile API is car-insurance-specific — it is the generic Formius "enter once, reuse everywhere" capability. ReQuoter is its first vertical consumer; as Formius becomes its own platform this engine is expected to migrate there, with ReQuoter supplying only the insurer-specific schema keys and curated sites. Keep these Features free of car-insurance assumptions so the migration stays cheap. (Concept: `~/projects/sneat-co/backstage/spec/ideas/formius.md`.)

Full design (approved 2026-06-30):
`docs/superpowers/specs/2026-06-30-ai-form-autofill-extension-design.md`.

## Recommended Direction

A Manifest V3 browser extension with three parts (content script, background
service worker, popup/side panel) backed by endpoints added to an existing
Sneat backend module. The
content script serializes a form's fields to **metadata only** (no values) and
computes a form fingerprint. The backend resolves `schema key → form field` via
a hosted LLM **only on a cache miss**, storing the result in a **shared,
fingerprint-keyed cache** so one user effectively "teaches" a form for everyone.
Profile **values** travel a separate path (Profile API → extension → DOM) and
are filled locally; the user reviews every field and submits the form himself.

Two trust boundaries are non-negotiable: (1) values never reach the LLM — it
sees only field metadata + schema key *names*; (2) the extension is the only
place values and the live DOM meet.

An **observe-&-learn** loop closes the gap on unmapped fields: with consent, the
extension captures what the user types, routes the **value** to his own profile
and the **selector↔key association** (no value) to the mapping cache.

## Alternatives Considered

- **In-browser/on-device model** — strongest privacy story, but big download,
  weaker accuracy on messy forms, harder to ship. Deferred, not rejected.
- **Direct extension→LLM-provider calls** — simplest to prototype, but no
  mediation/audit and awkward key management; weak for a privacy-first product.
- **Pure hand-authored deterministic mappings** — most reliable, zero model
  cost, but doesn't scale past curated sites and abandons the AI idea.
- **Per-user cache** — simpler trust model, but every user pays the first-hit
  LLM cost on every form; loses the network effect of a shared cache.

## MVP Scope

Prove the full pipeline end-to-end on a handful of **curated car-insurance
sites**, pre-seeded with verified mappings: detect form → resolve/cache mapping →
fill from profile → user reviews → user submits, plus observe-&-learn on
unmapped fields.

## Not Doing (and Why)

- Auto-submitting forms — the user always submits; PII autofill demands a human in the loop.
- Generic "any site" coverage in v1 — curated insurer sites first for reliability and a good first impression.
- Direct DB access from the extension — always via the authenticated backend API; one trust boundary.
- On-device model inference — deferred; v1 uses backend + shared cache.

## Key Assumptions to Validate

| Tier | Assumption | How to validate |
|------|------------|-----------------|
| Must-be-true | An LLM given only field metadata + schema key names can map fields accurately enough to be useful. | Run the resolver against the curated sites' real forms; measure correct-mapping rate per field. |
| Must-be-true | A form fingerprint (domain + path + structure hash) is stable across visits yet changes when the site's form changes. | Snapshot curated forms over time; assert hash stability and that edits flip the hash. |
| Should-be-true | The mapping applier can make framework-controlled (React/Angular) inputs register filled values. | Apply against fixture forms incl. a React-controlled form; assert value "sticks" + events fire. |
| Should-be-true | Users will consent to observe-&-learn and benefit from a fuller profile next time. | Pilot the save-new prompt; measure opt-in and profile-enrichment rate. |
| Might-be-true | A shared cache is safe if `candidate` mappings are flagged and only graduate to `verified` after success. | Track mis-fill reports on `candidate` vs `verified`; tune graduation threshold. |

## SpecScore Integration

- **New Features this would create:**
  - `form-reader` — detect forms, serialize fields to metadata, compute fingerprint
  - `mapping-resolver-cache` — shared fingerprint cache, LLM resolver, trust states, override merge
  - `profile-autofill-review` — fetch values, apply mapping, review-and-submit UX
  - `observe-and-learn` — capture manual fills → profile + mapping correction
  - `extension-auth-profile-api` — extension auth + Profile API (values + schema keys)
- **Existing Features affected:** the Profile + mapping endpoints extend an existing Sneat backend module.
- **Dependencies:** existing Sneat/Firebase auth; an existing Sneat backend module (extended with the new endpoints); `libs/extensions/requoter/contract` profile schema.

## Open Questions

Resolved during specify (2026-06-30):

- **Graduation rule:** a `candidate` mapping auto-graduates to `verified` after N successful uncorrected uses (N configurable), with a manual verify/revoke override.
- **Backend home:** the Profile + mapping endpoints extend an existing Sneat backend module rather than standing up a new service.
- **Skip policy:** no held field is withheld by default — every mapped value autofills; the review-before-submit screen is the guard.
- **New schema keys:** captured values save to the user's profile immediately under a provisional key; the novel key is quarantined from the shared contract schema until human review.
- **SPA detection:** form detection re-runs after a short DOM-mutation settle window, re-armed on SPA route changes.

---
*This document follows the https://specscore.org/idea-specification*
