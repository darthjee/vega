# Plan: Decide on rate limiting for API token requests

Issue: [21-decide-on-rate-limiting-for-api-token-requests.md](../../issues/21-decide-on-rate-limiting-for-api-token-requests.md)

## Overview
Record in the API tokens spec that token requests are not rate-limited for now, when that must be revisited, and the defaults to start from. Documentation only.

## Context
`docs/agents/specs/api-tokens/security.md` still lists rate limiting as an open question. No route opts in with `@AllowApiToken()` yet, so there is no token traffic to limit.

## Implementation Steps

### Step 1 — Replace the open question with the decision
In `docs/agents/specs/api-tokens/security.md`, rewrite the body of the `## Rate limiting` section (keep the heading, so the hub's Fold map still covers it):

- **Decision:** API token requests are not rate-limited. The first route that opts in with `@AllowApiToken()` must decide a limit before shipping.
- **Rationale:** the four points under "Decision" in the issue.
- **Direction for that decision:** the "Direction for the revisit" list in the issue, marked as defaults and not as existing behavior.
- **Rejected alternatives:** the four under "Alternatives considered" in the issue.

Do not cite issue numbers inside the section, so the fold can carry it over unchanged. The section needs no `Required tests` entry, as no behavior changes.

## Files to Change
- `docs/agents/specs/api-tokens/security.md` — replace the "Rate limiting" open question

## Notes
- If the spec has already been folded when this is implemented, edit `docs/agents/architecture/security/api-tokens.md` instead.
- The "Global admin visibility" open question in the same file is not part of this issue.
