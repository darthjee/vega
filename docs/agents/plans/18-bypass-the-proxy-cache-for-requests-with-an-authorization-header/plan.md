# Plan: Bypass the proxy cache for requests with an Authorization header

Issue: [18-bypass-the-proxy-cache-for-requests-with-an-authorization-header.md](../../issues/18-bypass-the-proxy-cache-for-requests-with-an-authorization-header.md)

## Overview
A new proxy middleware keeps any request carrying an `Authorization` header out of the cache, in dev and prod. `security` reviews the result read-only.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:fa0a0b31239bb32fb0dc91ac0150a59fda222bcb9f0ae9ed5176eb2ee9f9d9bb`
The spec wins on technical detail; the issue on scope.

See [proxy.md](proxy.md) for the full plan.
