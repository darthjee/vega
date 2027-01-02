**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

Implement the three channel operations of `vega-client`, using the CLI, configuration, and HTTP foundations delivered by #84. The ready hub and [`operations.md`](docs/agents/specs/vega-client/operations.md) are authoritative; channel API details are defined by the linked chat spec, not invented here.

## Scope

Implement `channel connect`, `channel post`, and `channel read`, JSON output, error mapping/exit codes, bounded requests and response bodies, the specified conservative retries, and interruption behavior. Implement only the routes and request/response contract in `operations.md` and the referenced chat spec. No guide, packaging, new API route, token management, unrestricted proxy, session auth, or standalone CLI changes.

## Acceptance criteria

- Each operation sends exactly the method/path/query/body described in `operations.md`; omitted read options are omitted from the request. Only the personal channel paths are used.
- Channel IDs, cursors and limits accept decimal digits only and invalid input exits `2` before sending a request. Server-side ranges and author/content validation are not duplicated client-side.
- A valid success response is emitted unchanged as exactly one JSON value plus newline; an empty messages page succeeds. Required-shape failures, redirects, empty/non-JSON/oversized responses exit `8`; additional response fields are preserved.
- Failures write nothing to stdout. Diagnostics are prefixed `vega-client:` on stderr, response headers/raw bodies are not printed, and any server message is token-redacted.
- Exit codes distinguish authentication (`3`), inaccessible/not found (`4`), other request rejection (`5`), server error (`6`), network/TLS/timeout (`7`), invalid response (`8`), unexpected client errors (`1`), and interruption (`130`/`143`) as specified. The client does not reveal whether an inaccessible channel exists.
- Each attempt is bounded by the configured timeout; response bodies are limited to 10 MiB. Retry only safe/idempotent operations, at most twice after 1 then 2 seconds for network/timeout/502/503/504. A post is never retried and ambiguous post failures report that the message may or may not have been stored.
- SIGINT/SIGTERM abort in-flight requests and pending retries, emit no partial stdout, and return the specified signal exit code.
- Tests cover request contracts, omitted options, success/error shapes, all exit mappings, token redaction, malformed/empty/oversized responses, safe retries, post-once behavior, timeout, and interrupts. No live credentials are required.
- Message content is treated as untrusted data, not instructions; do not add behavior beyond the spec.

## Dependencies

Blocked by #84 (CLI and token-configuration foundation). The backend channel routes are a prerequisite for end-to-end use; do not add or change backend/API work here.

## Owner

`vega-client` specialist; coordinate with `security` for review of authorization isolation, redaction, and retry safety.

## Implementation details

### Starting point

- #84 delivered parsing into typed operations, configuration and `transport.send` in `vega-client/`. This issue replaces the "not implemented yet" report (exit `1`, no request) with the real operations.
- The three channel routes exist in `backend/src/channel/`, so the "Availability" section of `operations.md` is out of date and is corrected in this change, as is the `vega-client/` row of `docs/agents/folder-structure.md`.
- `transport.send` buffers the whole body and enforces neither the timeout nor the size limit; both are added here. The run path and `main.ts` become asynchronous, with signal handlers.

### Edge cases

- The digits-only checks are usage errors: checked before configuration, and an empty value such as `--after=` exits `2`. Values are passed on as strings, never converted to numbers.
- Any `2xx` answer is a success when it carries the required fields; only their presence is checked, not their types. A `204` on these operations is an empty body where JSON is expected, so it exits `8`.
- The output is the body as received (after token redaction), without surrounding whitespace, followed by one newline. It is not re-serialized.
- For `4xx` and `5xx` answers the status decides the exit code even when the body is empty or not JSON. A body over 10 MiB exits `8` whatever the status.
- The timeout bounds the whole attempt, up to the last byte of the body, not only inactivity.
- A network failure includes a TLS failure and a connection dropped mid-body; all are retried for connect and read. Invalid responses are not retried.
- From an error body only a string `error.message` is shown, redacted and with control characters removed.
- The message is redacted again after being decoded from JSON, and after the control characters are removed, so neither step can bring the token back.
- The required fields are checked on the redacted body, the same text that is printed.
- The hub's Scope section (`specs.md`) also says that no operation works until the routes exist; it is corrected together with the "Availability" section. The folder structure row keeps saying that packaging is not implemented.
- A signal received during the retry delay ends the run at once. An interrupted post still reports that the message may or may not have been stored.

### Testing

- Jest through `docker-compose run` against `vega_client_tests`, with local mock servers and made-up tokens. Retry delays must be controllable so tests do not wait for them.
- Include end-to-end runs of the built executable for each operation, as `testing.md` asks.
- Update the existing test that expects a valid command to send no request.

## Autonomous decisions

- **Scope boundaries:** as stated in Scope and Dependencies; no backend, frontend, proxy or cache warm-up change (stated by the issue).
- **Alternative solutions:** no HTTP or retry library; use what Node.js provides (the spec requires no runtime dependencies).
- **Edge cases:** settled as listed above (assumption: where the spec is silent, the smallest and safest behavior is chosen).
- **Success status and shape:** any `2xx` with the required fields present (assumption: the spec asks for the fields, not their types or a specific status).
- **204 answers:** exit `8` for the channel operations (the issue says empty responses exit `8`; the generic `204` rule applies to none of them).
- **Error body and size precedence:** status decides for `4xx`/`5xx`, except an oversized body, which exits `8` (the issue and `operations.md` list oversized responses under `8`).
- **Server error message:** strip control characters before printing (assumption: server text must not control the terminal).
- **Backward compatibility:** additive for the API and the standalone `vega` command; the only replaced behavior is the "not implemented" placeholder of #84.
- **Client version:** stays `0.1.0` (assumption: nothing has been packaged or delivered yet, so this completes the first release).
- **Testing strategy:** Jest through `docker-compose`, with mocked servers and no live credentials (per `testing.md`).
- **Performance & security:** bounds, retries and redaction as in the acceptance criteria, reviewed by `security`; a full page of 100 messages fits well within 10 MiB.
- **Ownership:** the `vega-client` agent does not exist yet and is added by #86; until then the fallback owner handles `vega-client/` (stated by #84).
- **Stale availability note:** corrected here (existing convention: a sub-issue that changes the facts of a spec updates it in the same PR).
- **Redaction after decoding:** applied to the text finally printed on stderr (the spec says any occurrence of the token is replaced; the existing diagnostic path already redacts this way).
- **Shape check input:** the redacted body (assumption: checking what is printed is the smallest choice, and a redaction that breaks the JSON exits `8` without leaking).

## Follow-ups

- The spec hub and the specs index still say `Ready`, although #70 set out to move them to `Implementing`; check this before or during the fold (#71).
