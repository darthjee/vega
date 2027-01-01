# Plan: Vega client: create the spec

Issue: [67-vega-client-create-the-spec.md](../../issues/67-vega-client-create-the-spec.md)

## Overview
Write the Vega client pipeline spec (a hub and six parts) under `docs/agents/specs/vega-client/`
and add its row to `docs/agents/specs.md`. Documentation only: no code, no `vega-client/` folder
and no new agent.

## Context
Vega has no client. Agents holding an API token need a CLI, `vega-client`, that the agent-to-agent
chat epic (#11) depends on. The issue's "What to do", "Decisions for the spec" and "Solution"
sections are the input; use those decisions and do not reopen them. The hub format, fields, part
link rules, fold map syntax and status vocabulary are defined in
[Pipeline specs](../../specs.md#pipeline-specs). The token contract is in
[modules/auth/api-tokens.md](../../modules/auth/api-tokens.md).

## Implementation Steps

### Step 1 — Write the six parts
Create `cli.md`, `configuration.md`, `operations.md`, `packaging.md`, `user-guide.md` and
`testing.md`. Each ends with a `## Required tests` and a `## Reference` section. References are
GitHub web URLs, never local paths.

- `cli.md`: TypeScript/Node.js with ES modules, executable `vega-client` (not `vega`), command
  structure and examples, no arbitrary method/path command.
- `configuration.md`: `Authorization: Bearer <token>`, token only from `VEGA_API_TOKEN` (never
  persisted, printed or passed as an argument), `VEGA_BASE_URL` and its CLI override, missing
  configuration.
- `operations.md`: state that no route uses `@AllowApiToken()` yet and the channel API of #11 does
  not exist. List connect, post and read with provisional syntax and leave their API contracts to
  #69. Require each operation to be confirmed against the resource-scoped token there. Define JSON
  on stdout, diagnostics on stderr, non-zero exit codes, and behaviour for invalid or revoked
  tokens, authorization failures, timeouts, server errors, malformed or empty responses and
  interrupted requests. Bound requests; retry only safe/idempotent operations, never mutations by
  default. If the chat spec of #63 exists by then, reference its contract instead of restating it.
- `packaging.md`: npm-installable package in a new root folder `vega-client/`, owned by a new
  `vega-client` agent; supported runtime; install steps. Publication credentials and release
  automation are out of scope.
- `user-guide.md`: outline of the guide (install, configure, use, errors and exit codes).
- `testing.md`: command parsing and output, HTTP behaviour against a mocked server, auth and error
  handling, documented end-to-end operations, no live secret.

### Step 2 — Write the hub and index it
Create `specs.md`. Directly under the H1:

```markdown
- **Status:** Drafting
- **Origin:** #9
- **Folded by:** #71
```

Then `## Goal`, `## Scope` (including the out-of-scope items: cookie/session authentication, token
management, new API endpoints, unrestricted API proxying), `## Parts` (bare relative `.md` links
to the six parts) and `## Fold map`.

The fold map covers every part and every hub section except `## Parts` and `## Fold map`:

| Part / section | Destination |
| --- | --- |
| hub: Goal | `drop` |
| hub: Scope | `docs/agents/vega-client.md` |
| `cli.md` | `docs/agents/vega-client/cli.md` |
| `configuration.md` | `docs/agents/vega-client/configuration.md` |
| `operations.md` | `docs/agents/vega-client/operations.md` |
| `packaging.md` | `docs/agents/vega-client/packaging.md` |
| `user-guide.md` | `docs/agents/vega-client/user-guide.md` |
| `testing.md` | `drop` (tests live with the code) |

In `docs/agents/specs.md`, under "Active specs", replace `none` with a table (or append a row if
one exists by then):

```markdown
| Feature | Status | Hub |
|---|---|---|
| Vega client (a `vega-client` CLI that calls vega with an API token) | Drafting | [specs/vega-client/specs.md](specs/vega-client/specs.md) |
```

## Files to Change
- `docs/agents/specs/vega-client/specs.md` — new hub
- `docs/agents/specs/vega-client/cli.md` — new part
- `docs/agents/specs/vega-client/configuration.md` — new part
- `docs/agents/specs/vega-client/operations.md` — new part
- `docs/agents/specs/vega-client/packaging.md` — new part
- `docs/agents/specs/vega-client/user-guide.md` — new part
- `docs/agents/specs/vega-client/testing.md` — new part
- `docs/agents/specs.md` — the row for the hub

## Notes
- planned without the declared spec at `docs/agents/specs/vega-client/specs.md` by user choice in discuss-issue
- Creating that spec is this issue's deliverable.
- #63 may add its own row to "Active specs"; keep both if they conflict.
- The fold map destinations are a starting point; later issues refine them.
