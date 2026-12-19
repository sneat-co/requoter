---
format: https://specscore.org/plan-specification
status: Approved
---
# Plan: profile autofill review

**Status:** Approved
**Source Feature:** profile-autofill-review
**Date:** 2026-06-30
**Owner:** alex
**Supersedes:** —

## Summary

Implements the Approved `profile-autofill-review` Feature: the browser-extension
autofill-and-review pipeline that turns a served mapping plus locally-held
profile values into a verified, human-reviewed fill. Three subsystems are
touched. **Contract** (`libs/extensions/requoter/contract`, `ext-requoter-contract`)
gains the fill-state/report types under `src/dto/fill/`. **Internal**
(`libs/extensions/requoter/internal`, `ext-requoter-internal`) gains the
service logic: a background fill-set builder, the framework-safe mapping
applier, post-fill verification, and the fill-report builder under
`src/lib/services/`. **Shared** (`libs/extensions/requoter/shared`,
`ext-requoter-shared`) gains the Ionic side-panel review-before-submit UI.
Values live only in the extension and the page — never sent to the resolver or
cache — and the extension never submits the form. Consumes form-reader +
mapping-resolver-cache outputs and `@sneat/extension-requoter-contract` profile
types (`IProfileDbo`, `resolveDriverAddress`, `resolveProposerName`). All 6
Feature ACs are covered; none deferred.

## Approach

**Types first, then producers, then the UI consumer.** The fill-state union and
report shape (Task 1, contract) are imported by every downstream service and the
panel, so they land first. The pipeline then follows runtime data flow: the
background builder assembles the local `{selector → value}` set (Task 2); the
applier writes values framework-safely and dispatches real events (Task 3);
verification re-reads the DOM and reclassifies non-sticking fields (Task 4); the
report builder aggregates per-field states into grouped counts (Task 5); and the
side-panel UI renders the grouped review and guards submission (Task 6). Each
task depends only on artifacts produced earlier, so no task forward-references a
type or service a later task introduces.

**Testing is definition-of-done.** Every task is driven test-first per the repo
convention (colocated `*.spec.ts`, Vitest `describe`/`it`/`expect`): write the
failing spec, add the minimal implementation, watch it pass, then commit. Service
logic is exercised with jsdom-backed DOM fixtures (framework-controlled inputs
simulated via native value-setter descriptors); contract types/builders are
pure-function tested. Run a single lib's suite with
`pnpm exec nx test ext-requoter-<contract|internal|shared>`. A task without
meaningful tests is not complete.

## Tasks

### Task 1: Fill-state + fill-report contract types

**Verifies:** profile-autofill-review#ac:low-confidence-fields-flagged-for-review
**Depends-On:** —
**Status:** planning

Add `libs/extensions/requoter/contract/src/dto/fill/fill-state.ts` defining the
closed `FillState` union (`'filled' | 'low-confidence' | 'needs-attention' |
'unmapped'`), `IFillField { selector, label?, value?, state, confidence? }`, and
`IFillReport { filled, toCheck, learned, fields }`; re-export via a new
`src/dto/fill/index.ts` wired into `src/dto/index.ts` → `src/index.ts`. Test-first
in `fill-state.spec.ts`: a field carrying the served mapping's low-confidence
marker resolves to `state: 'low-confidence'` rather than `'filled'`.

### Task 2: Local fill-set builder (background worker)

**Verifies:** profile-autofill-review#ac:values-built-locally
**Depends-On:** 1
**Status:** planning

Add `libs/extensions/requoter/internal/src/lib/services/fill-set-builder.service.ts`
that takes the served mapping plus the signed-in user's `IProfileDbo`
(resolving values via `resolveDriverAddress`/`resolveProposerName` from
`@sneat/extension-requoter-contract`) and returns the local `{selector → value}`
fill set, including every mapped held value. Test-first in
`fill-set-builder.service.spec.ts`: the builder produces selector→value pairs in
memory and a stubbed resolver/cache transport is asserted to receive no profile
value.

### Task 3: Framework-safe mapping applier

**Verifies:** profile-autofill-review#ac:framework-controlled-input-registers-value
**Depends-On:** 2
**Status:** planning

Add `libs/extensions/requoter/internal/src/lib/services/mapping-applier.service.ts`
that, for each fill-set entry, writes the value through the element's native
value-setter descriptor and dispatches `input`/`change`/`blur` events so
React/Angular/Vue-controlled inputs register the change. Test-first in
`mapping-applier.service.spec.ts` using a jsdom input wired to a
React-style controlled setter: after `apply`, the framework state and the field
both reflect the new value.

### Task 4: Post-fill verification & needs-attention flagging

**Verifies:** profile-autofill-review#ac:failed-fill-flagged-not-falsely-reported
**Depends-On:** 3
**Status:** planning

Extend the applier (or add
`libs/extensions/requoter/internal/src/lib/services/fill-verifier.service.ts`) to
re-read each field's DOM value after the dispatched events and mark a field whose
value did not stick as `state: 'needs-attention'`. Test-first: an input whose
setter discards the write is classified `needs-attention` and is excluded from
the `filled` tally.

### Task 5: Fill-report builder (grouping & counts)

**Verifies:** profile-autofill-review#ac:held-values-not-withheld-by-default, profile-autofill-review#ac:low-confidence-fields-flagged-for-review
**Depends-On:** 4
**Status:** planning

Add `libs/extensions/requoter/internal/src/lib/services/fill-report.service.ts`
that folds the verified `IFillField[]` into an `IFillReport`, grouping fields by
`FillState` and computing "N filled, M to check, K learned". Test-first in
`fill-report.service.spec.ts`: every mapped held value (including a sensitive one)
appears as a fillable field and is not withheld, and low-confidence fields land
in the `toCheck` group rather than `filled`.

### Task 6: Side-panel review-before-submit UI

**Verifies:** profile-autofill-review#ac:user-reviews-before-submission, profile-autofill-review#ac:held-values-not-withheld-by-default
**Depends-On:** 5
**Status:** planning

Add the Ionic side-panel component
`libs/extensions/requoter/shared/src/lib/fill-review/fill-review-panel.component.ts`
that renders the `IFillReport` grouped by state (filled / please-check /
needs-attention / unmapped), lets the user edit or clear any value, and exposes
no submit action — the user clicks the site's own submit control. Test-first in
`fill-review-panel.component.spec.ts`: the panel renders each group, a held
sensitive value is shown editable (not withheld), and no form-submit is dispatched
by the component.

## Open Questions

None at this time.

---
*This document follows the https://specscore.org/plan-specification*
