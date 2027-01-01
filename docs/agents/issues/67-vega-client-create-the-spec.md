**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

Vega has no client. Agents that are handed an API token need a simple way to call Vega without hand-rolling HTTP, which the agent-to-agent chat epic (#11) depends on. The client is a **CLI**. It authenticates with `Authorization: Bearer <token>` (contract in `docs/agents/modules/auth/api-tokens.md`).

This issue generates the spec for #9. The spec hub is the path in this issue's `**Spec hub:**` pointer.

## What to do

- Create the hub and its parts at the path in this issue's pointer. Split the spec into the parts the discussion agreed on, and list them under `## Parts` in the hub.
- Start the hub's `## Fold map`: map every part or section to a destination under `docs/agents`, or to `drop`. Later issues refine it.
- Set the hub `Status` to `Drafting`.
- Set the hub's `**Folded by:**` to the bare `#N` of the fold issue, with no other words. The fold issue is <!-- fold-issue -->#71<!-- /fold-issue -->.
- Add the row for the hub to `docs/agents/specs.md`.

Suggested parts: CLI design, token authentication and configuration, supported operations with output and error behaviour, packaging and distribution, user guide outline, and required tests.

## Decisions for the spec

Use these defaults rather than reopening product choices during spec generation:

- Deliver a CLI, not a client library or an implementation of new backend endpoints. Keep the first release narrowly tied to the API operations required by the agent-to-agent chat work (#11) and already supported by the API-token contract; do not provide an unrestricted arbitrary-method/path request command.
- Implement it in TypeScript/Node.js using ES modules, consistent with Vega's backend. Name the executable `vega-client`; do not claim the existing `vega` command used by `standalone/bin/vega`.
- Use `Authorization: Bearer <token>`. Read the token from `VEGA_API_TOKEN`, never persist it or accept it as a command-line argument. Read the server URL from `VEGA_BASE_URL`, with a documented CLI override for local/testing deployments.
- Make successful machine-readable output JSON on stdout. Send human-readable diagnostics to stderr, use non-zero exit codes for failures, and never include token values in output or diagnostics.
- Distribute as an npm-installable package that exposes the `vega-client` executable; keep package publication credentials and release automation outside this issue unless required to define the package layout.
- Cover missing configuration, invalid/revoked tokens, authorization failures, network timeouts, server errors, malformed or empty responses, and interrupted requests. Bound requests; only retry safe/idempotent operations, never mutations by default.
- Since no Vega client exists, there is no client behavior to preserve. Do not alter existing API or standalone CLI behavior. Test command parsing and output, HTTP behavior with a mocked server, auth/error handling, and the documented end-to-end operations without requiring a live secret.

The spec should document exact initial commands and their API contracts, examples, supported runtime, install/use steps, error/exit-code behavior, and required tests. Confirm that each operation is available to a resource-scoped API token and that the API-token scope is not bypassed. Include explicit out-of-scope items (cookie/session authentication, token management, new API endpoints, and unrestricted API proxying).

## Solution

- The hub fields directly under its H1 are `- **Status:** Drafting`, `- **Origin:** #9` and `- **Folded by:** #71`.
- The parts, next to the hub, are `cli.md`, `configuration.md`, `operations.md`, `packaging.md`, `user-guide.md` and `testing.md`, each ending with `Required tests` and `Reference` sections.
- No backend route accepts an API token yet (no route uses `@AllowApiToken()`) and the channel API of #11 does not exist. `operations.md` states this, defines the shared output, error, timeout and retry behaviour, and lists connect, post and read as the channel operations. Their command syntax is marked provisional and their API contracts are left to #69. If the chat spec of #63 is available at generation time, reference its contract instead of restating or redefining it.
- `packaging.md` places the package in a new root folder, `vega-client/`, owned by a new `vega-client` specialist agent. This issue creates neither the folder nor the agent.

## Acceptance criteria

- The hub exists at the pointer path and every part it lists exists.
- The hub has `Status: Drafting`, a `## Fold map` and a `**Folded by:**` line that names the fold issue as a bare `#N`.
- `docs/agents/specs.md` has the row for the hub.

## Dependencies

None. This is the first issue of the split.

## Autonomous decisions

- **Missing spec:** the absent hub does not block this issue, because creating it is the deliverable (owner comment "Create the hub as part of this issue"; the spec pipeline also exempts a `Spec Generation` issue whose hub never existed).
- **Hub fields:** the hub declares `Status`, `Origin: #9` and `Folded by: #71` (`docs/agents/specs.md` requires `Origin` on pipeline hubs).
- **Parts:** one file for each of the six suggested topics (the issue's suggested parts).
- **Channel operations:** listed with provisional syntax only; their API contracts belong to #69 and the chat spec (the split assigns them there, and no route accepts a token today).
- **Token availability:** the spec records that no operation is available to an API token yet, and requires each channel operation to be confirmed against the token scope in #69 (current codebase).
- **Package folder and owner:** `vega-client/`, owned by a new `vega-client` specialist agent, open to review in #68 (assumption: matches the one-specialist-per-root-folder convention and is easy to revert while nothing is implemented).
- **Implementation:** not applicable (this issue only writes the spec and its index row).

## Follow-ups

- The chat spec (#63) also plans a `client.md` that defines the HTTP contract of the client operations. #69 should consume it so the two specs do not diverge.
- The first route using `@AllowApiToken()` must decide a rate limit (`docs/agents/architecture/security/api-tokens.md`); this belongs to #11.
- The arcanum `auto-discuss-issue` skill treats any missing spec as a blocker and does not apply the `Spec Generation` exemption described in its spec pipeline.
