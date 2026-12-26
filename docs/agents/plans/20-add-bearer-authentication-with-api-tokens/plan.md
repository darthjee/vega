# Plan: Add Bearer authentication with API tokens

Issue: [20-add-bearer-authentication-with-api-tokens.md](../../issues/20-add-bearer-authentication-with-api-tokens.md)

## Overview
Add `ApiTokenGuard` and the `@AllowApiToken(resourceType)` opt-in so a route can authenticate a Bearer API token. No production route opts in; behaviour is proven on test-only controllers.
Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:b486b63188d701420b00fb566e137d23d1cbe8267a55b7c231920cea1d03b948`
The spec wins on technical detail; the issue on scope.

See [backend.md](backend.md) for the full plan.
