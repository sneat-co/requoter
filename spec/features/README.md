---
format: https://specscore.md/features-index-specification
---

# Features

Feature specifications for this project.

## Index

| Feature | Status | Description |
|---------|--------|-------------|
| [form-reader](form-reader/README.md) | In Review | Detect insurer forms, serialize fields to metadata (no values), compute a stable form fingerprint. |
| [mapping-resolver-cache](mapping-resolver-cache/README.md) | In Review | Resolve schema-key to form-field mappings via a hosted LLM on cache miss, store in a shared fingerprint-keyed cache with candidate/verified trust states and override merge. |
| [profile-autofill-review](profile-autofill-review/README.md) | In Review | Fetch profile values, apply a mapping to the live DOM (framework-safe), and present a review-before-submit UX with a fill report. |
| [observe-and-learn](observe-and-learn/README.md) | In Review | With consent, capture what the user types into unmapped fields: route values to the profile and selector-to-key associations to the mapping cache. |
| [extension-auth-profile-api](extension-auth-profile-api/README.md) | In Review | Authenticate the extension against Sneat/Firebase and expose a Profile API returning profile values plus the schema key list. |

## Open Questions

None at this time.

---
*This document follows the https://specscore.md/features-index-specification*
