# Specifications

SpecScore-formatted specifications for this project.

## Positioning: ReQuoter is a niche implementation of Formius

This repo implements **ReQuoter**, the **car-insurance vertical of [Formius](https://github.com/sneat-co/backstage/blob/main/spec/ideas/formius.md)** — Sneat's reusable personal-profile platform ("Enter once. Reuse everywhere."; autofill is one surface over the profile, not the product; concept at `~/projects/sneat-co/backstage/spec/ideas/formius.md`). The **generic machinery** specced here — AI form reading, schema-key↔field mapping with a shared cache, observe-and-learn, the extension auth + Profile API, and the reusable profile data model — **is the Formius layer**; the **car-insurance specifics** (the driver block, cover basics, the Assetus car integration, curated insurer sites) are the niche built on top. The profile here is intended as a consented Formius view composed from the canonical Sneat modules (`contactus`, `Assetus`) rather than a forked silo. As Formius graduates into its own platform, this generic layer is expected to migrate there, leaving ReQuoter as Formius's first vertical consumer. New specs in this repo should keep the Formius-generic and car-insurance-niche concerns clearly separable.

## Contents

| Directory | Purpose |
|---|---|
| [`features/`](features/README.md) | Feature specifications — one per sub-system |
| [`ideas/`](ideas/README.md) | Pre-spec one-pagers exploring problem-direction-MVP |

## Open Questions

None at this time.
