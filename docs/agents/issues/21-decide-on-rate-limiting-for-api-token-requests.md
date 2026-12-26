# Issue: Decide on rate limiting for API token requests

## Description

The API token work (#5) ships without rate limiting. A token is 384 random bits, so guessing one is not a realistic threat. What is left open is abuse throttling: a valid or leaked token, or a flood of invalid ones, calling the API without limit. Vega has no general per-request rate-limiting mechanism; only password recovery and device authorization are throttled, each by its own guard.

## Expected Behavior

### Decision

**No rate limiting for API token requests now.** It must be revisited before the first route opts in with `@AllowApiToken()`.

- No route opts in today, so no request can be authenticated by a token yet. There is no traffic to limit and nothing to size a limit against.
- An invalid token costs one SHA-256 and one indexed lookup. Throttling that alone would not stop a flood: the same client can call any other endpoint.
- A leaked token is limited to one resource and one owner, never has admin access, and can be revoked. `lastUsedAt` shows whether it is in use.
- The realistic damage (for example message spam) depends on what the opted-in route does, so its limit belongs with that route's design.

### Acceptance criteria

- The spec (or the permanent doc) no longer lists rate limiting as an open question.
- It states that tokens are not rate-limited, and that the first `@AllowApiToken()` route must decide a limit before shipping.

No tests are needed, as nothing executable changes.

## Solution

### Scope

Documentation only:

- In `docs/agents/specs/api-tokens/security.md`, replace the "Rate limiting" open question with the decision, the revisit trigger and the direction above.
- The fold (#8) carries that section into `docs/agents/architecture/security/api-tokens.md`. The permanent text must state the behavior and the trigger without citing issues. If the fold has already run, edit the permanent doc instead.

Out of scope:

- Any code, configuration or dependency change.
- Throttling login or other cookie/anonymous endpoints.
- Quotas, message size and abuse handling for agent chat (#11), beyond the revisit trigger.

### Direction for the revisit

These are defaults to start from, not commitments to build now.

- **Where:** the backend, after `ApiTokenGuard`. The proxy has no rate-limiting mechanism, and in production the backend is reachable directly, so a proxy limit could be bypassed.
- **Key:** the token id. Not the client IP: it can be shared by every client in the standalone distribution, and `X-Forwarded-For` is only as trustworthy as the proxy chain in front of the backend.
- **Scope:** opted-in routes, writes first. Cookie sessions are unaffected.
- **Limit:** 60 writes per minute per token, configurable through an environment variable, answering `429` with `Retry-After`.
- **Counter storage:** in memory, per backend instance, unless several instances are run by then. A database write per request is not justified.
- **Invalid tokens:** no separate throttle. A flood of them is a general edge concern, not specific to tokens.

### Alternatives considered

- **Per-token limit now:** rejected. It would guard no route and could not be exercised end to end.
- **Limit at the proxy:** rejected, see "Where" above.
- **IP-based throttle on failed token attempts:** rejected. Guessing is not a threat, and shared client IPs would let one bad caller block others.
- **Never limit:** rejected. A route that accepts writes from unattended agents changes the picture.
