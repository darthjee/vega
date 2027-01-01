# Plan: Vega client: refine CLI design and distribution

Issue: [68-vega-client-refine-cli-design-and-distribution.md](../../issues/68-vega-client-refine-cli-design-and-distribution.md)

## Overview

Edit three parts of the Vega client spec in place (`cli.md`, `configuration.md`, `packaging.md`),
filling the gaps listed in the issue, and keep `testing.md` consistent. Documentation only, owned
by the architect.

## Context

#69 still has to define the channel operations, so the hub stays `Drafting` and the channel command
syntax stays provisional.

Spec: [Vega client](docs/agents/specs/vega-client/specs.md)
Spec revision: `sha256:2ad4346049c8d9a74be9dd67d8ec4c2bd2af3d13cd8de6711b2927947cf34fb2`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — CLI design and configuration

Apply the issue's `cli.md` list (parsing rules, message and author as arguments only) and its
`configuration.md` list (setting the token safely, child process inheritance, loopback definition,
TLS verification, no proxy variable support). Add a required test for each new rule.
Relies on: [cli.md](../../specs/vega-client/cli.md),
[configuration.md](../../specs/vega-client/configuration.md)

### Step 2 — Packaging, versioning and testing consistency

Apply the issue's `packaging.md` list (delivery by locally built tarball, `prepack`, independent
semantic version, `private`, `UNLICENSED`, yarn, upgrade and removal), add required tests, and
extend the coverage table of `testing.md`.
Relies on: [packaging.md](../../specs/vega-client/packaging.md),
[testing.md](../../specs/vega-client/testing.md)

## Files to Change

- `docs/agents/specs/vega-client/cli.md` — parsing rules and message input
- `docs/agents/specs/vega-client/configuration.md` — token supply, TLS, loopback, proxies
- `docs/agents/specs/vega-client/packaging.md` — delivery, versioning, package fields, lifecycle
- `docs/agents/specs/vega-client/testing.md` — coverage of the new rules

## Notes

- No part or section is added, renamed or removed, so the `## Fold map` does not change.
- `operations.md` is left as it is; its outdated note about the chat spec belongs to #69.
