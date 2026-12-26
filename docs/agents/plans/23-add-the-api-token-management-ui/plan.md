# Plan: Add the API token management UI

Issue: [23-add-the-api-token-management-ui.md](../../issues/23-add-the-api-token-management-ui.md)

## Overview
Add the API token page (`#/api-tokens`, `#/orgs/:orgId/api-tokens`) to the frontend: list, create,
one-time secret and revoke, with an empty resource type registry. No backend, proxy or cache change.

Spec: [API tokens](docs/agents/specs/api-tokens/specs.md)
Spec revision: `sha256:4665ec46a40591a4defc20d398d4ea53fc0b42464d3b85021875d5e4a3f61bb2`
The spec wins on technical detail; the issue on scope.

## Agents involved

- [frontend](frontend.md)
- [architect](architect.md)

## Shared contracts

The architect documents what the frontend builds, using these names:

- Routes `/api-tokens` and `/orgs/:orgId/api-tokens`, page key `api-tokens`.
- Permission action `ACTIONS.MANAGE_API_TOKENS = 'manage_api_tokens'`, minimum role `admin`.
- Registry `frontend/assets/js/utils/apiTokens/resourceTypes.js`, exporting an array (empty) of
  `{ type: string, displayName: string, loadResources(context): Promise<Array<{id: number, name: string}>> }`.
