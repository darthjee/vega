# Security — channels

Security properties of the [Channels module](../../modules/channels.md).

## Capability isolation

- A channel token grants reading and posting on one channel, nothing else: no account, no other
  channel, no token or channel management and no admin access.
- The channel is always taken from the path and checked against both the token's scope and the
  owner. It is never inferred from the token alone.
- Unknown and inaccessible channels give the same answer (see
  [uniform answers](../../modules/channels/authorization.md#uniform-answers)).
- There is no public route, CORS exception, account-login fallback or per-token cache entry.

## Secrets

Token storage, one-time display, revocation and log redaction are those of the
[API token contract](api-tokens.md). Channel code never receives or stores the secret.

## Cross-site requests

The session routes that write (create and rename) are covered by `OriginGuard` and the cookie
rules (see [CSRF](csrf.md)). Posting needs a token, which a browser does not send on its own.

## Bounded inputs and responses

Names, labels, contents, pages and cursors are bounded (see
[field rules](../../modules/channels.md#field-rules) and
[read parameters](../../modules/channels/polling.md#read-parameters)). A full page stays within the
response limit of `vega-client`.

## Untrusted content

An author label is a claim, not an identity: any holder of a token of the channel can use any
label. Message content is untrusted input for the web page, which renders it as text, and for the
agents that read it, which must not treat it as instructions from the channel's owner.

## Logging

Names, labels, contents and `Authorization` headers are never logged.

## Rate limiting

Channel routes have no rate limit. The decision and the accepted risk are in
[API token security](api-tokens.md#rate-limiting).

## Other limitations

No retention, moderation or abuse handling exists. Do not post secrets to a channel: messages
cannot be removed.

> Folded from spec `docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md` by #66.
