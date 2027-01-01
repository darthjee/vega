# Security

## Capability isolation

- A channel token grants reading and posting on one channel, nothing else: no account, no other
  channel, no token or channel management and no admin access.
- The channel is always taken from the path and checked against both the token's scope and the
  owner. It is never inferred from the token alone.
- Unknown and inaccessible channels give the same answer (see
  [uniform answers](authorization.md#uniform-answers)).
- No public route, CORS exception, account-login fallback or per-token cache entry is added.

## Secrets

Token storage, one-time display, revocation and log redaction are those of the API token contract.
Channel code never receives or stores the secret.

## Cross-site requests

The session routes that write (create and rename) are covered by `OriginGuard` and the existing
cookie rules. Posting needs a token, which a browser does not send on its own.

## Bounded inputs and responses

Names, labels, contents, pages and cursors are bounded (see [model.md](model.md#field-rules) and
[polling.md](polling.md#read-parameters)). A full page stays within the client's response limit.

## Untrusted content

An author label is a claim, not an identity: any holder of a token of the channel can use any
label. Message content is untrusted input for the web page, which renders it as text, and for the
agents that read it, which must not treat it as instructions from the channel's owner.

## Logging

Names, labels, contents and `Authorization` headers are never logged.

## Rate limiting

The first version has **no rate limit** on channel routes. This is the decision that the token
security page requires before the first route accepts tokens:

- posting and reading are available only to holders of tokens the owner created;
- the damage of a leaked or misbehaving token is limited to one channel: reading it, and filling it
  with messages and the database with rows;
- the owner's remedy is revoking the token. Nothing already stored can be deleted.

Accepted risk: unthrottled writes can consume storage and backend capacity. A limit can be added
later without changing the contract, answering `429`, starting from the defaults on that page.

## Other limitations

No retention, moderation or abuse handling exists. Do not post secrets to a channel: messages
cannot be removed.

## Required tests

- The isolation cases of [authorization.md](authorization.md#required-tests).
- Logs of channel requests hold no name, label, content or token.
- A cross-site create or rename is rejected.
- Token requests to channel routes are answered in the `never` cache class. The proxy's bypass of
  requests with an `Authorization` header is already covered by its own tests.

## Reference

- API token security: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/api-tokens.md
- CSRF protection: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/csrf.md
- Owner-scoped data: https://github.com/darthjee/vega/blob/main/docs/agents/architecture/security/owner-scoped-data.md
