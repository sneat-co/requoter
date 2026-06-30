# AI Form-Autofill Browser Extension — Design

**Date:** 2026-06-30
**Status:** Approved (design); pending implementation plan
**Project:** ReQuoter (Sneat extension)

## Problem

ReQuoter's promise is "enter your details once, never fill the same insurance
form again." To deliver that on third-party insurer websites we need a browser
extension that reads an insurer's form, maps the user's stored profile data onto
the right fields, fills them, lets the user review, and lets the user submit.

The hard part is **field mapping** — every insurer's form is structured
differently. We use a small/hosted LLM to map the user's data *schema* to the
form's fields, while keeping personal data (PII) out of the model entirely.

## Goals

- Read a form's fields and fill them from the user's ReQuoter profile.
- Use an LLM to map `schema key → form field`, **without ever sending PII values
  to the model**.
- Keep cost/latency low via a shared, fingerprinted mapping cache.
- Let users review every filled field and submit the form themselves.
- Learn from what users manually type: enrich their profile and improve mappings.

## Non-goals

- Auto-submitting forms (the user always submits).
- Generic "works on any site" coverage in v1 (curated insurer sites first).
- Direct DB access from the extension (always via the authenticated backend API).
- On-device/in-browser model inference (revisit later; v1 uses backend + cache).

## Key decisions (from brainstorming)

| Decision | Choice |
| --- | --- |
| Where the AI runs | **Hybrid: shared cache + backend LLM.** Model runs only on cache miss / changed form. |
| Cache scope | **Shared/global**, keyed by form fingerprint; one user "teaches" a form for everyone. |
| v1 scope | **Curated car-insurance sites**, pre-seeded with verified mappings. |
| Mapping engine | **LLM-first**, with custom mapping/re-mapping (curated + user corrections) layered on top. |
| Auth/data | Extension authenticates via existing Sneat/Firebase auth; pulls profile values from backend API. |
| Learning | **Observe-&-learn**: capture manually-typed values → user profile; capture selector↔key → mapping cache. |

## Architecture

```
┌─────────────────────────── Browser extension (MV3) ───────────────────────────┐
│  content script        background service worker          popup / side panel    │
│  • detect form         • holds auth (scoped token)        • "Fill with my data" │
│  • serialize fields    • fetch profile VALUES from API    • review & confirm     │
│    (metadata only)     • get/put mappings (cache API)     • sign-in entry        │
│  • apply mapping       • call mapping resolver on miss    • show fill report     │
│  • observe & learn     • mediate all PII                   • save-new prompt      │
│  • collect corrections                                                           │
└───────────────┬───────────────────────────────┬───────────────────────────────┘
                │ metadata + schema KEY names      │ auth token
                ▼ (never values)                   ▼
        ┌──────────────────────────────────────────────────────┐
        │              Sneat backend (your app)                  │
        │  • Profile API       → returns user's profile VALUES   │
        │  • Mapping cache API → get/put by form fingerprint     │
        │  • Mapping resolver  → calls hosted LLM on cache miss   │
        │  • Override store    → curated + user corrections       │
        │  • Ingest/learn      → values→profile, assoc→cache      │
        │         DB: profiles · mappings · overrides             │
        └──────────────────────────────────────────────────────┘
```

### Trust boundaries

1. **Values never reach the LLM.** The resolver receives only field metadata +
   schema *key names*; it returns `key → selector` mappings. Profile values
   travel on a separate path (Profile API → extension → DOM).
2. **The extension is the only place values and the live DOM meet.** Filling
   happens client-side. The only data sent back is anonymized mapping
   corrections (selectors + key names, no values) and — with explicit consent —
   captured values routed to the user's own profile.

### Repo placement

- New browser-extension app: `apps/requoter-extension/` (Manifest V3).
- Reuses `libs/extensions/requoter/contract` for the **profile schema** (field
  keys + types) so web app and extension share one definition of a profile field.
- New backend endpoints (Profile, Mapping cache, Resolver, Override, Ingest).

## Components

### Extension — content script
- **Form detector** — finds candidate forms; waits out dynamic/multi-step
  rendering; handles iframes/shadow DOM.
- **Field serializer** — per field: tag, `type`, `name`, `id`, `autocomplete`,
  `placeholder`, `<label>` text, nearby text, select options. **No values.**
- **Mapping applier** — writes values and dispatches `input`/`change`/`blur`
  events so framework-controlled inputs register them; verifies the value stuck;
  marks each field filled/low-confidence/skipped.
- **Observe-&-learn module** — for fields the mapping didn't cover, watches what
  the user types (opt-in), capturing metadata + value on blur/submit.
- **Correction collector** — records user edits to filled fields and
  unmapped-field captures as candidate corrections.

### Extension — background service worker
Holds the scoped auth token; the only component that talks to the backend.
Fetches profile values, gets/puts mappings, submits corrections/captures.
Mediates all PII so content scripts stay thin.

### Extension — popup / side panel
"Fill with my data" trigger; review-before-submit table; fill report; sign-in
entry; "save to your profile?" confirmation for captured data.

### Backend (new)
- **Profile API** — returns the signed-in user's profile values + schema key list.
- **Mapping cache API** — `get(fingerprint)` / `put(fingerprint, mapping)`.
- **Mapping resolver** — on cache miss, calls hosted LLM with metadata + key
  names → `key → selector` + per-field confidence.
- **Override store** — curated (verified) + user corrections, merged over base.
- **Ingest/learn endpoint** — values → user profile; associations → candidate cache.

### Shared (`contract` lib)
The profile **schema** (field keys + types) imported by both web app and
extension. The LLM maps *to these keys*.

## Data & cache flow

### Form fingerprint (cache key)
`domain` + `path-pattern` + `structureHash`, where the hash comes from the
ordered, normalized field signatures (type + name/id + label), ignoring values
and volatile attributes. The `structureHash` is also the **version**: a site
change → new hash → cache miss → re-resolve. No silent stale mappings.

### Fill path (cache hit)
1. Content script detects form → builds field metadata + fingerprint → background.
2. Background `cache.get(fingerprint)` → base mapping + overrides, **merged**.
3. Background fetches profile values separately → hands content script
   `{selector → value}`.
4. Applier fills; popup shows review table; user confirms → user submits.

### Resolve path (cache miss / new form)
1. Background sends metadata + schema key names to resolver → LLM returns
   `key → selector` + confidence.
2. Stored as **candidate** and served immediately (low-confidence flagged).

### Trust states (safety valve for the global cache)
- `candidate` — LLM-computed, not yet trusted; served to the learner,
  low-confidence flagged, never silently trusted for everyone.
- `verified` — curated by us, or graduated after enough successful, uncorrected
  uses.
- **Serving precedence:** verified override → verified mapping → candidate.
  v1 curated sites ship pre-seeded as `verified`.

### Observe-&-learn path
1. For unmapped fields the user fills, content script captures `{metadata, value}`
   (opt-in).
2. Background sends **metadata only** to resolver to classify the field into an
   existing schema key (or propose a new one) — still no value to the LLM.
3. The **value** → ingest endpoint → user's profile under that key (after the
   "save to your profile?" confirmation).
4. The **association** (selector ↔ key) → candidate correction → improves shared
   mapping; can graduate to `verified`.

Net effect: a half-mapped form becomes fully mapped after one motivated user
fills it once — and that user's profile grows at the same time.

## Review-and-submit UX

Golden rule: the user always sees what was filled and always presses submit.
We never auto-submit.

- **Trigger** — explicit "Fill with my data" (or proactive offer on a known
  form). Never fills without an explicit action.
- **Fill + review** — fields fill in place, highlighted; side panel lists fields
  by state:
  - ✅ **Filled** (high confidence) — key → value shown.
  - ⚠️ **Low confidence** — filled but flagged "please check".
  - ❔ **Unmapped** — no data/mapping; observe-&-learn watches these.
  - ⛔ **Skipped** — sensitive fields we hold but don't autofill silently
    (configurable).
- **Corrections** — user edits any field; the edit is captured (selector ↔ key)
  and feeds the cache.
- **Save-new prompt** — non-blocking: "Save *Annual mileage* to your profile for
  next time?" → confirm before anything hits the DB.
- **Submit** — user clicks the **site's own** submit button; we don't intercept it.
- **Fill report** — "N filled, M to check, K learned."

Follows Sneat screen-flow rules — entry (detected form / popup) and exit (back
to the insurer's own flow) are wired to real screens; no orphan states.

## Error handling

- **Not signed in / token expired** → sign-in CTA opens Sneat web-app auth; resumes.
- **Backend unreachable / resolver timeout** → serve cached mapping if any;
  else fail soft ("couldn't prepare autofill right now"), form untouched, retry
  offered. Never partially fill silently on error.
- **Cache miss + LLM failure** → fall back to heuristic/curated override; else
  mark all fields unmapped and let observe-&-learn capture the manual fill.
- **Stale mapping (selector not found)** → per-field "selector missing"; trigger
  re-resolve (structure likely changed → new fingerprint).
- **Low-confidence / wrong fill** → never blocks; flagged; correction is the
  recovery path.
- **Framework didn't register a value** → applier verifies DOM value after
  dispatching events; if it didn't stick, mark needs-attention, don't claim
  success.
- **Permissions** → MV3 host permissions requested narrowly (curated insurer
  domains for v1), not `<all_urls>`.

## Testing

- **Unit** — fingerprint/structure-hash stability; mapping-merge precedence
  (verified override > verified > candidate); serializer emits **no values**
  (privacy regression guard).
- **Contract** — resolver request schema asserts only metadata + key names are
  sent (automated PII-leak guard); response validated against `key → selector`.
- **Component/integration** — applier against fixture forms incl. a
  React-controlled form, a multi-step form, and a select-heavy form; verifies
  value sticks + correct events fire.
- **E2E (Playwright)** — against saved HTML snapshots of v1 curated sites
  (deterministic, not live): detect → fill → review → correct → learn.
- **Privacy assertions are first-class, required tests** — values never appear in
  resolver/cache payloads.

## Open questions / future

- Heuristics-first optimization (Approach B) once we see which fields rules nail.
- Graduation thresholds for `candidate → verified`.
- On-device inference as a later privacy enhancement.
- Multi-step wizard state carry-over across pages.
