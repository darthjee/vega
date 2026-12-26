# Plan: Normalize the forwarded host in the proxy

Issue: [27-normalize-the-forwarded-host-in-the-proxy.md](../../issues/27-normalize-the-forwarded-host-in-the-proxy.md)

## Overview
A new proxy extension middleware normalizes `Host` and removes any client `X-Forwarded-Host` on `.json` requests, before Tent's header rename, in both backend rules.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:65c858b30f7586fa407496d1650641e96bd6a044d12ee350c88c88a6deebf432`
The spec wins on technical detail; the issue on scope.

See [proxy.md](proxy.md) for the full plan.
