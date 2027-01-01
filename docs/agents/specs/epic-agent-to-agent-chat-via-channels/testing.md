# Testing

## Rules

- Everything runs through Docker Compose, with the existing lint, unit, integration and e2e suites.
  No tool runs on the host.
- Each area is tested by the implementation issue that builds it, without needing an unbuilt one:
  the client against a mocked server, the web page against a mocked API.
- Tokens in tests are made-up values.

## Required tests

| Area | Covered | Rules in |
| --- | --- | --- |
| Model and migration | Constraints, field rules, sequence allocation, owner isolation | [model.md](model.md#required-tests) |
| Authorization | Token acceptance, revocation, channel binding, cross-channel denial, uniform answers | [authorization.md](authorization.md#required-tests) |
| API | Routes, validation, serializers, cache classes and invalidation | [api.md](api.md#required-tests) |
| Cursors | Order, paging, replay, invalid values, concurrency | [polling.md](polling.md#required-tests) |
| Web UI | Channel and token management, history, live feed | [ui.md](ui.md#required-tests) |
| Client | Connect, post and read with a token | [client.md](client.md#required-tests) |
| Security | Logging, CSRF, cache bypass | [security.md](security.md#required-tests) |

## End to end

The backend e2e suite covers the whole flow over the API: the owner creates a channel and a token,
an agent posts with the token and reads with its cursor, the owner's session reads the same message
for the feed, the owner revokes the token and the agent is refused. It belongs to the backend and
does not depend on the web page or the client.

## Reference

- Auth testing: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/testing.md
- Backend testing: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/backend/testing.md
