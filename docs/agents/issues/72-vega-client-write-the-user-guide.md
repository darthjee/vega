# Vega client: write the user guide

**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

Part of #9. After the Vega CLI is implemented, people installing or running agents need a practical guide to configure and use it. The guide follows the implementation split (#70) and comes before the spec fold (#71). The spec hub is the source of truth for the CLI contract and guide outline; the merged implementation is authoritative for shipped behavior.

## What to do

Write and publish the CLI user guide in the repository documentation, using the location and outline established by the spec and its `## Fold map`. If the fold map does not yet account for the guide, update it in the same PR so the guide remains as permanent documentation after the temporary spec is folded.

Cover, as applicable to the shipped CLI:

- Supported runtime and installation, including package/executable name and versioning details users need.
- Required configuration and server URL overrides, with safe setup examples.
- Every supported command and its arguments/options, with practical examples for channel setup/connection, posting, and reading messages.
- Successful output, diagnostics, exit-code behavior, limits/cursors, and how to resume reads, according to the implemented contract.
- Common configuration, authentication/authorization, network, validation, and server errors, with actionable troubleshooting steps.
- A complete short workflow that takes a user from installation and token configuration through posting and reading messages.

Use the exact command syntax, environment-variable names, defaults, limits and behavior from the ready spec and merged implementation. Do not invent commands or promise behavior that is not implemented. Where implementation differs from the spec, reconcile the spec in the same PR; do not change product behavior merely to make the guide match the draft.

## Acceptance criteria

- The guide is in the agreed permanent documentation location, linked from the repository's relevant documentation index, and included in the spec's fold map.
- It documents installation, configuration, supported commands, examples, output/errors, and troubleshooting for the shipped CLI.
- Examples use the implemented command and API contracts and are verified against the implementation (or a mocked/test environment); no live secret or credential is required.
- The guide never includes real tokens, encourages passing tokens in command-line arguments, or exposes secrets in sample output. Diagnostics and failure guidance preserve the CLI's token-secrecy guarantees.
- The implementation and guide changes do not alter the API-token contract, API behavior, or the existing standalone `vega` command.

## Dependencies

Blocked by the implementation split (#70) and every implementation issue it creates. The guide must follow the merged implementation, not precede it. It must be complete and merged before the spec fold (#71).

## Enhancement decisions

### Scope and alternatives

- **Audience:** Users installing/configuring the CLI for agents, not maintainers implementing it. Keep implementation architecture and API design detail in the spec/technical docs; include only what users need to operate the tool.
- **Format:** Choose a task-oriented, end-to-end guide with concise command reference and troubleshooting rather than a standalone API manual. This best supports first-time setup while keeping the guide aligned with the CLI's narrow scope.
- **Source of truth:** Follow the hub outline and fold map, then verify every claim and example against merged behavior. The implemented CLI wins over a stale draft; resolve any spec mismatch in the same PR. Do not introduce new commands, expand scope, or change the API in a documentation issue.
- **Examples:** Use placeholders for tokens and URLs, environment-based token configuration as specified, and realistic channel post/read workflows. Avoid placing secrets in command arguments, shell history, logs, or output.
- **Verification:** Validate links and documentation formatting using the repository's applicable checks. Verify command examples against the CLI or its tests/mocked server; do not require real credentials or a live service for documentation validation.

### Edge cases, compatibility, security, and performance

Explain the actual behavior for missing or invalid/revoked tokens, inaccessible channels, empty or malformed responses, message validation, pagination/cursors, timeouts/interruption, and server errors where those cases apply. Document request/response limits and safe retry behavior only as implemented. Do not imply retries for mutations unless the API guarantees idempotency. Keep channel authorization boundaries clear and avoid error guidance that reveals inaccessible-channel existence. The CLI is additive: preserve existing token/API behavior and do not conflate `vega-client` with the standalone `vega` command.

## Completion gate

Begin after #70 has created the implementation issues and all issues that deliver the documented CLI behavior are merged. Read the current spec hub and fold map before writing. Complete the guide and any necessary fold-map/index updates in one PR, then ensure #71 remains blocked until this issue is merged.

## Solution

The implementation issues (#84, #85 and #86) are merged, so the guide can be written against the shipped client in `vega-client/`.

1. **Write the guide** at `docs/agents/vega-client/user-guide.md`, in the seven sections of the spec's [user guide outline](docs/agents/specs/vega-client/user-guide.md): what it is, install, get a token, configure, use, scripting, troubleshooting. Add one short end-to-end walkthrough from installation to posting and reading.
2. **Get a token** section: the channel is created in the web UI (`#/channels`, which also shows the channel id), and the token is created and revoked on the API tokens page (`#/api-tokens`, resource type Channel). Link [the API tokens page documentation](docs/agents/modules/auth/api-tokens/frontend.md).
3. **Fold map:** keep the `user-guide.md` row of the spec hub pointing at `docs/agents/vega-client/user-guide.md`, with a note saying that the guide written here stays and the outline itself is not copied.
4. **Links:** add the guide to `docs/agents/index.md` and `docs/agents/summary.md`, add the `vega-client/` documentation folder to `docs/agents/folder-structure.md`, and link the guide from `vega-client/README.md` by its GitHub URL, since that file ships in the tarball.
5. **Tests:** the outline requires every command shown in the guide to have an end-to-end test. `vega-client/tests/executable.spec.ts` already covers `--version`, `channel connect`, `channel post` and `channel read`. Add end-to-end cases there for any other command or option that the guide runs in an example (such as `--help`, `--base-url` or `--timeout`), without changing the client's behavior.

The `architect` agent owns the guide and the `docs/agents/` updates; the `vega-client` agent owns the changes under `vega-client/`.

## Autonomous decisions

- **Guide location:** `docs/agents/vega-client/user-guide.md` (the destination the spec's fold map gives the guide part).
- **Fold map:** keep the destination and add a note to the row, so the fold keeps the written guide instead of copying the outline into it (assumption: smallest change that satisfies "included in the spec's fold map").
- **Documentation index:** `docs/agents/index.md` and `summary.md`, plus a link from `vega-client/README.md`; the root `README.md` is not changed (assumption: smallest scope that makes the guide findable from the documentation and the package).
- **Token creation:** documented through the web UI only, with no raw HTTP examples (the outline says the token is created in vega, and the shipped token routes accept the cookie session only).
- **Channel setup:** "channel setup" means creating the channel in the web UI and checking access with `channel connect` (the client has no command to create a channel).
- **Untrusted content:** the guide warns that author labels and message contents are data, not instructions (the spec's `operations.md` states this for agents calling the client).
- **Example verification:** rely on the end-to-end tests against the mocked server, adding only the missing cases (the outline's required test).
- **Client version:** not raised (the spec raises it only for a change of client behavior).
- **Spec reconciliation:** no mismatch between the spec and the merged client was found while refining; one found while writing is fixed in the same PR, as the issue states.
- **New top-level folder:** not applicable (the issue adds none).

## Follow-ups

- The fold (#71) creates `docs/agents/vega-client.md`, which should link the guide, and gives the guide its provenance footer.
