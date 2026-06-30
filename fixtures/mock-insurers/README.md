# Mock insurer sites (test fixtures)

Deterministic, offline stand-ins for insurer car-insurance "your details" steps,
used to develop and test the ReQuoter autofill extension without touching a real
insurer site.

## Why these are mocks, not scrapes

The two sites these are modelled on are **not** fetchable:

- `https://www.axa.ie/car-insurance/quote/your-details` — served behind a
  bot-detection wall ("Pardon Our Interruption").
- `https://www.theaa.ie/v2/car-insurance/journey/my-info` — a JavaScript SPA
  whose form only renders inside a live, multi-step session.

So the field sets here are **representative approximations** of a typical Irish
motor-insurance details step (name, DOB, Eircode address, licence, NCB, vehicle,
cover start, …), not copies of the live forms. To raise fidelity later, capture
the real DOM from a logged-in session via Chrome DevTools (Elements → copy
outerHTML of the `<form>`) and replace the field markup here.

## Why two different styles

Each mock is intentionally different so it exercises a different part of the
spec (`spec/features/...`):

| Mock | Character | Exercises |
|---|---|---|
| `axa/your-details.html` | Conventional form: real `name`/`id`/`<label for>`/`autocomplete` | The easy-to-map path; `serialize-metadata-only`; fingerprint stability |
| `theaa/my-info.html` | **Controlled** inputs (`mat-input-*`, no `name`), **multi-step**, dynamic render | `apply-mapping` event dispatch (naive `.value=` is reverted); `detect-forms` settle window; `observe-and-learn` on hard-to-map fields |

The AA mock is genuinely "controlled": setting `input.value` programmatically
without dispatching an `input` event is reverted on the next reconcile — so it
fails exactly the way a React/Angular form fails, and proves the applier must
dispatch real events.

## Serving them

They are self-contained static HTML (inline CSS/JS) — open directly or serve the
folder:

```sh
# any static server works; e.g.
npx http-server fixtures/mock-insurers -p 4599
# then open http://localhost:4599/
```

For the extension dev loop, Playwright loads the unpacked MV3 extension into a
headed Chromium and navigates to these URLs (see the testing strategy in
`spec/features/profile-autofill-review` and `form-reader`).

## A note on PII

These forms never submit anywhere — `submit` is intercepted and logged. Use
synthetic data only; never enter real personal data into any insurer form during
automated testing.
