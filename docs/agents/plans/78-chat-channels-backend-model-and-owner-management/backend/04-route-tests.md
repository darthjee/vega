# Route, authorization and security tests

End-to-end specs over the in-memory harness (`buildAuthTestApp` / `useApiTokenTestApp`, with the
API token and owner-context guards, `ChannelModule` imported and repository overrides for both
channel entities), issuing tokens through the existing token routes.

Relies on: [API required tests](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#required-tests),
[Authorization required tests](../../../specs/epic-agent-to-agent-chat-via-channels/authorization.md#required-tests),
[Security required tests](../../../specs/epic-agent-to-agent-chat-via-channels/security.md#required-tests), [Testing rules](../../../specs/epic-agent-to-agent-chat-via-channels/testing.md#rules).

- Success, status codes and exact response fields; empty list; duplicate names.
- Invalid `name` and unknown fields (owner fields included) answer `400`, also on rename of an
  unknown id.
- Access table for the four routes: anonymous `401`; owner session; own-channel token on show;
  token-only requests to list, create and rename `401`.
- Identical `404` bodies (`timestamp` aside): unknown, malformed and foreign id, token of another
  channel (same or other user), token for another user's channel, organization token, other resource
  type, global admin on a foreign channel.
- Unknown or revoked token `401`; a `Bearer` show request with a valid cookie never falls back to it.
- Cache headers per route (show is `never`); create and rename answer
  `X-Cache-Invalidate: /channels`.
- `/orgs/:orgId/channels...` answers `404` for all four routes.
- Captured logs hold no name or token; cross-site create and rename answer `403`.

## Files to Change
- `backend/tests/channel/support/` (new harness)
- `backend/tests/channel/channel.controller.crud.e2e-spec.ts` (new)
- `backend/tests/channel/channel.controller.validation.e2e-spec.ts` (new)
- `backend/tests/channel/channel.controller.access.e2e-spec.ts` (new)
- `backend/tests/channel/channel.controller.security.e2e-spec.ts` (new: cache headers, no org path,
  logging, cross-site)
