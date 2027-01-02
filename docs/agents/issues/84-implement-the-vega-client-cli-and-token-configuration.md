**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

Implement the foundation of the `vega-client` CLI described by the ready Vega client spec. This issue owns command-line parsing and token/server configuration; channel requests and packaging are separate implementation issues. The hub and its linked parts are the source of truth.

## Scope

Implement the TypeScript/Node.js CLI entry point and the command/option parsing in [`cli.md`](docs/agents/specs/vega-client/cli.md), and token authentication plus server URL configuration in [`configuration.md`](docs/agents/specs/vega-client/configuration.md). Cover global options, `--help`, `--version`, usage/configuration errors, `VEGA_API_TOKEN`, `VEGA_BASE_URL` and `--base-url`, and the shared HTTP client configuration/security foundations needed by the operations issue.

Do not implement channel HTTP operations, packaging/distribution, a guide, token management, cookie/session authentication, arbitrary API proxying, or changes to the standalone `vega` command/API.

## Acceptance criteria

- The `vega-client` command structure and parsing rules match `cli.md`, including global options before or after commands, both option-value forms, repeated/unknown/missing/invalid option handling, and exit `2` before requests on usage errors.
- `--help` and `--version` work without configuration or network access; successful help/version output is plain text and exits `0`.
- Configuration is sourced only from `VEGA_API_TOKEN`, `VEGA_BASE_URL`, and `--base-url` with the precedence and validation defined in `configuration.md`; no configuration file or disk persistence is introduced.
- API requests are prepared to use `Authorization: Bearer <token>` only; no cookie, fallback login or token-accepting argument/option/input is added.
- Token secrecy is preserved in diagnostics and server-derived output, including redaction when a server echoes the token. Enforce TLS verification, never follow redirects, honor `NODE_EXTRA_CA_CERTS`, and do not honor HTTP proxy variables, as specified.
- URL validation, insecure non-loopback HTTP warning, timeout bounds/default, and all other configuration behavior match the spec.
- Tests cover the required parsing, help/version, validation, precedence, redaction, TLS/redirect/proxy, warning, and no-request-on-error cases from `cli.md` and `configuration.md`, without live credentials.

## Dependencies

No implementation issue blocks this foundation. Channel operations and packaging depend on this issue.

## Owner

`vega-client` specialist (to be added by the packaging issue); coordinate with `security` for review of token handling and TLS guarantees.

## Implementation details

### Package scaffolding

This issue creates `vega-client/` with only what is needed to build, lint and test the code: `package.json` (`vega-client`, ES modules, `private: true`, version `0.1.0`, `engines.node >=22`, no runtime dependencies, Yarn), TypeScript, Jest and ESLint configuration following the backend conventions, a `docker-compose` service for it, CircleCI test and lint jobs running on every push, and the `vega-client/` entry in `docs/agents/folder-structure.md`. Issue #86 completes the package: pack-time build, tarball contents, package README, install/upgrade/uninstall checks and the specialist agent.

### Boundary with the channel operations (#85)

- This issue parses every `channel` command into a typed operation and validates global options and configuration. A valid command then reports on stderr that the operation is not implemented yet and exits `1`, sending no request.
- The digits-only checks of channel id, cursor and limit from `operations.md` belong to #85, as do request building, JSON output, status-to-exit-code mapping, enforcement of the timeout, size limit, retries and interruption.
- This issue delivers the transport foundation, tested directly against local mock servers: Bearer header, no cookies, TLS verification, no redirect following, no proxy, path prefix handling and token redaction.

### Edge cases

- Usage errors are checked before configuration errors; both exit `2` with nothing on stdout.
- No command at all, or a group without a command, is a usage error.
- `--help` is shown even when required arguments or configuration are missing, but an unknown or repeated option still exits `2`. With both `--help` and `--version`, help is printed.
- `--timeout` accepts decimal digits only, in the range 1 to 300.
- `--base-url` given with an empty or invalid value is an error and never falls back to `VEGA_BASE_URL`. A valid `--base-url` makes the environment value irrelevant, even if invalid.
- Diagnostics never echo the value of the token or of the server URL (which may carry credentials). Unexpected errors print a redacted message, no stack trace, and exit `1`.
- `--help` with no command, or with only the group (`channel --help`), prints the matching usage and exits `0`.
- An empty `--message` or `--author` value passes parsing; content rules are left to the server.
- The insecure-HTTP warning is printed once the configuration of a `channel` command validates, so it appears even before #85, ahead of the "not implemented" message. `--help` and `--version` never print it.

### Continuous integration details

- The compose service and CircleCI jobs reuse the Node images and job shape already used by the other packages, on Node.js 22 or later.
- The test job uploads coverage like the backend and frontend ones, and `coverage-final` waits for it. Release jobs do not depend on the new jobs.

### Security and testing

- Requests use `node:http` / `node:https` with a dedicated agent and an explicit `rejectUnauthorized: true`, so that environment variables do not turn verification off or route through a proxy.
- Argument parsing uses Node's own facilities (such as `util.parseArgs`), detecting repeated options explicitly.
- Tests use made-up tokens and local mock servers. Test certificates and keys are generated at test time, not committed.

## Autonomous decisions

- **Scope boundaries:** parsing, configuration and transport foundation only; channel behavior stays in #85 and distribution in #86 (stated by the issue).
- **Package scaffolding:** this issue creates the minimal `vega-client/` development package and compose service (assumption: tests must run through `docker-compose` and #86 is blocked by this issue, so it cannot provide them).
- **Continuous integration:** add the test and lint jobs now (existing convention: every project folder is tested in CircleCI on every push, as `packaging.md` also requires).
- **Specialist ownership:** the `vega-client` agent is still added by #86, as the issue states; until then the files are handled by the fallback owner, with `infra` for compose and CircleCI.
- **Valid command before #85:** report "not implemented" and exit `1` without a request (assumption: smallest behavior that does not fake success).
- **Alternative solutions:** no argument-parsing or HTTP library (the spec requires no runtime dependencies).
- **Edge cases:** settled as listed above (assumption: where `cli.md` and `configuration.md` are silent, the smallest and safest behavior is chosen).
- **Backward compatibility:** additive only; no change to the backend, frontend, API or standalone `vega` command (stated by the issue and spec).
- **Testing strategy:** Jest through `docker-compose`, with local mock servers and no live credentials (per `testing.md`).
- **Performance & security:** transport guarantees as in `configuration.md`, reviewed by `security`; performance is not applicable beyond the bounded `--timeout` value.
- **Help without a full command:** print the program or group usage and exit `0` (spec: `--help` gives the usage of the program or of a command).
- **Empty message or author:** accepted by the parser (spec: content and label rules are left to the server).
- **Insecure HTTP warning timing:** printed when a channel command's configuration validates (assumption: makes the spec's warning testable before #85).
- **CI images and coverage:** reuse the existing Node images and coverage upload, with `coverage-final` waiting for the new test job (existing CircleCI convention).
- **Release gating:** release jobs do not require the client jobs (assumption: no release artifact contains the client).

## Follow-ups

- The "Availability" section of `operations.md` still says the chat routes are not implemented; check it against the current backend when doing #85 or folding the spec (#71).
- The scope of #86 should be read as completing the `vega-client/` package created here, not creating it from scratch.
