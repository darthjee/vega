# Plan: Vega client: write the user guide

Issue: [72-vega-client-write-the-user-guide.md](../../issues/72-vega-client-write-the-user-guide.md)

## Overview

Write the user guide of the shipped `vega-client`, link it from the documentation, and cover every
command it shows with an end-to-end test.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:24cc083e994be447a52c03abbbabf880b5756f5cebef8195109a47178d239128`
The spec wins on technical detail; the issue on scope.

## Agents involved

- [vega-client](vega-client.md)
- [architect](architect.md)

## Shared contracts

The client's behavior does not change and its version stays `0.1.0`. The guide (`architect`) may
run, beyond what `vega-client/tests/executable.spec.ts` already covers (`--version`,
`channel connect`, `channel post`, `channel read --after --limit`), only these, which
`vega-client` covers end to end: `--help` (program and `channel post --help`), `--base-url`,
`--timeout`, `--message=<value starting with ->`, and the failing `channel read` answered `401`.
The guide lives at `docs/agents/vega-client/user-guide.md`; the package README links it by
`https://github.com/darthjee/vega/blob/main/docs/agents/vega-client/user-guide.md`.
