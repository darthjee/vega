# vega-client Plan: Vega client: write the user guide

Main plan: [plan.md](plan.md)

## Shared contracts

No behavior change, no version change. Cover end to end the commands the guide runs, and link the
guide from the README by
`https://github.com/darthjee/vega/blob/main/docs/agents/vega-client/user-guide.md`.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:c8e59ee90b7b84cbc9a1e2ee92cf5daa8d75171d4a57791a1770146f9afc2d6c`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — End-to-end cases
Add to `tests/executable.spec.ts`, against the mocked server: `--help` and `channel post --help`
with no configuration; `--base-url` overriding `VEGA_BASE_URL`; `--timeout`;
`--message="- done"`; `channel read` answered `401` (stderr line and exit `3`).
Relies on: [testing.md](../../specs/vega-client/testing.md), [user-guide.md](../../specs/vega-client/user-guide.md#required-tests)

### Step 2 — README link
Link the guide from `vega-client/README.md`.

## Files to Change
- `vega-client/tests/executable.spec.ts` — new end-to-end cases
- `vega-client/README.md` — link to the guide

## CI Checks
- `vega-client`: `docker-compose run --rm vega_client_tests yarn coverage` (CI job: `vega_client_tests`)
- `vega-client`: `docker-compose run --rm vega_client_tests yarn lint` (CI job: `vega_client_checks`)
