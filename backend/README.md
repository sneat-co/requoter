# requoter/backend — ReQuoter Go orchestration module

`github.com/sneat-co/requoter/backend` — the thin Sneat-Go module that exposes
**`POST /v0/requoter/onboard`** and orchestrates the existing canonical-module
facades to create a quote-ready profile in one call. Implements the approved
`spec/features/requoter-backend` feature. Mirrors `listus`/`assetus`.

## Status (2026-06-30)

**Builds + `go vet` clean. Real-Firestore e2e PASSES end-to-end** —
car + insurance-document + driver + profile all persisted to a live database.

| Step | State |
|---|---|
| Module skeleton + `requoterext.Extension()` | ✅ done |
| `POST /v0/requoter/onboard` handler + DTO | ✅ done |
| Car → `facade4assetus.CreateAsset` (vehicle) | ✅ done, persists to Firestore |
| **Insurance policy → `facade4assetus.CreateAsset`** (document, `extra.InsuredAssetID`→car) | ✅ done, persists to Firestore |
| Drivers → `facade4contactus.CreateMember` | ✅ done, persists to Firestore |
| Profile store (`dal4requoter`/`dbo4requoter`, FillLess composition) | ✅ done, persists + read back |
| **Recurring renewal happening** → `facade4calendarius.CreateHappening` (Type=recurring, Repeats=yearly) | ✅ done, persists to Firestore |
| Register `requoterext.Extension()` in `sneat-go-backend` | ⏳ pending (one-line add + go.mod `require`) |
| Drop the local `replace … assetus` | ✅ done — now `require assetus/backend v0.2.0` (published) |
| Drop the local `replace … sneat-core-modules` | ⏳ pending the `GenerateNewSpaceModuleItemKey` fix being published (see below) |

The annual insurance renewal is a **recurring (yearly) Calendarius happening**
anchored on the policy renewal date. Assetus's `expiring_documents` query is a
complementary lookup, not a substitute. Creating any happening required fixing the
`GenerateNewSpaceModuleItemKey` bug (below) — done on a local
`sneat-core-modules` worktree, wired via the one remaining `replace`.

## Run the e2e

Requires the Firebase CLI + Java (both present in dev).

```sh
cd <a dir with a firebase.json that maps the firestore emulator to :8080>
firebase emulators:exec --only firestore --project demo-requoter \
  'cd /path/to/requoter/backend && GOOGLE_CLOUD_PROJECT=demo-requoter \
   go test ./facade4requoter/ -run TestOnboard_AgainstFirestoreEmulator -v'
```
The test skips automatically when `FIRESTORE_EMULATOR_HOST` is unset (unit CI stays green).

## Known upstream bug (blocks the renewal-happening step)

`sneat-core-modules/spaceus/dal4spaceus/space_module_item_key_generator.go:25`
`GenerateNewSpaceModuleItemKey` does `if _, err = tx.Exists(ctx, key); err != nil { if dal.IsNotFound(err) {…} }`.
But `tx.Exists` returns `(false, nil)` for a free key — **no error** — so the
"key is free" branch is never taken and it loops to
`"too many attempts to generate a random happening ID"`. **Fix:** use the bool:
`exists, err := tx.Exists(ctx, key); if err != nil { return … }; if !exists { return key }`.
(Same bug the eventus/rsvp-express harness hit; tracked upstream.) Re-enable the
renewal assertion in the e2e once fixed.

## Outstanding (from adversarial review — see commit history)

- **Partial-failure contract vs `apicore.ReturnJSON`:** on a returned error,
  `ReturnJSON` discards the response body, so `OnboardResponse.FailedStep` +
  records-so-far never reach the client. Decide one model (return `err==nil` and
  carry failure in the body, or document onboard as fail-with-leak).
- **No cross-module transaction** → orphan records on mid-sequence failure. Up-front
  `Validate` now reduces this (car.name / driver names / renewalDate checked before
  any write), but a real fix needs the shared `…Tx` variants under one transaction,
  and/or idempotency + cleanup.
- **Car make/model/reg/year** are accepted but not yet mapped into the Assetus
  vehicle extra (`+ AddVehicleRecord` not wired yet).
- `CoverStartDate` should be its own field, not aliased to the renewal date.
- `OnboardDriver.IsPrimary` / `OnboardCar.Prospective` are accepted but not yet used.

## Layout

`const4requoter` (ExtensionID) · `dto4requoter` (Onboard request/response) ·
`facade4requoter` (Onboard orchestrator + e2e) · `dal4requoter`/`dbo4requoter`
(profile store) · `api4requoter` (route + handler) · `requoterext` (Extension()).
Deps pinned to the host `sneat-go-backend` versions.
