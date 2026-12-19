---
format: https://specscore.org/feature-specification
status: In Review
---

# Feature: Extension auth & profile API

> [SpecsCore.**Studio**](https://specscore.studio): | [Explore](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/extension-auth-profile-api?op=explore) | [Edit](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/extension-auth-profile-api?op=edit) | [Ask question](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/extension-auth-profile-api?op=ask) | [Request change](https://specscore.studio/app/github.com/sneat-co/requoter/spec/features/extension-auth-profile-api?op=request-change) |
**Status:** In Review
**Source Ideas:** ai-form-autofill

## Summary

Authenticate the extension against Sneat/Firebase and expose a Profile API returning profile values plus the schema key list.

## Problem

The extension needs the user's profile data, but it must never touch the
database directly. We need a single trust boundary: the user signs in once
through the existing Sneat/Firebase auth, the extension holds a scoped token,
and all profile data flows through an authenticated backend API. The schema key
list this API returns is the same vocabulary the resolver maps against, sourced
from the shared `contract` library.

## Behavior

### Extension authentication

#### REQ: extension-auth

The extension authenticates the user against the existing Sneat/Firebase auth
(sign-in opens the Sneat web app), then holds a scoped token used by the
background service worker for every backend call. The extension never holds
database credentials and never connects to the database directly.

### Profile API

#### REQ: profile-api

An authenticated Profile API returns the signed-in user's profile values plus
the list of schema key names (the field vocabulary defined in
`libs/extensions/requoter/contract`). Requests without a valid token are
rejected.

### Session expiry handling

#### REQ: session-expiry

When the token is missing or expired, backend calls fail in a way the extension
surfaces as a sign-in prompt; after the user re-authenticates, the interrupted
action can resume. Expired tokens never silently return stale or empty profile
data as if successful.

## Acceptance Criteria

### AC: profile-fetch-requires-a-valid-token

Fetch requires a valid token.

Scenario: reject unauthenticated profile request
Given a request to the Profile API without a valid token
When the API handles it
Then it rejects the request and returns no profile data.

### AC: profile-response-carries-values-and-schema-keys

Response carries values and schema keys.

Scenario: serve profile to the extension
Given an authenticated request from the extension
When the Profile API responds
Then the response includes the user's profile values and the schema key list drawn from the contract library.

### AC: expired-session-prompts-sign-in-rather-than-failing-silently

Session prompts sign-in rather than failing silently.

Scenario: token expiry mid-use
Given the user's token has expired
When the extension attempts a backend call
Then the extension shows a sign-in prompt and does not present stale or empty data as a successful result.

## Open Questions

None — resolved during specify (2026-06-30): the Profile + mapping endpoints extend an existing Sneat backend module rather than a new standalone service.

---
*This document follows the https://specscore.org/feature-specification*
