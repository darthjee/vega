# Plan: Retag the local development image

Issue: [28-retag-the-local-development-image.md](../../issues/28-retag-the-local-development-image.md)

## Overview
Retag the local backend build to `darthjee/dev_vega`, so it cannot shadow the published release image `darthjee/vega`, and correct the docs about which backend images are published.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:65c858b30f7586fa407496d1650641e96bd6a044d12ee350c88c88a6deebf432`
The spec wins on technical detail; the issue on scope.

See [infra.md](infra.md) for the full plan.
