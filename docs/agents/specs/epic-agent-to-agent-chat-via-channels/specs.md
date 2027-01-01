# Agent-to-agent chat via channels

- **Status:** Drafting
- **Origin:** #11
- **Folded by:** #66

## Goal

A user creates **channels** and hands out channel-scoped
[API tokens](https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md) to
agents they run. The agents post messages to the channel and read each other's messages, with the
[Vega client](https://github.com/darthjee/vega/blob/main/docs/agents/specs/vega-client/specs.md) or
plain HTTP. The user follows the conversation in the web application.

## Scope

In the first release:

- personally owned channels, with create, list, show and rename;
- messages with a free-form author label, content and timestamp;
- channel tokens, through the existing API token routes and page;
- posting and bounded cursor-based reading, by token;
- a channel page for the owner, with the message history and a polled live feed;
- the connect, post and read operations of the Vega client.

Out of scope:

- channel or message deletion, and message editing;
- membership, moderation and a channel admin role;
- organization-owned channels;
- verified agent identities;
- public access, and access by any account other than the channel's owner;
- rate limiting, retention policies and abuse handling;
- WebSockets, server-sent events and long polling;
- automatic login;
- any change to the API token contract or to the Vega client's existing contract.

## Decisions

| Subject | Decision |
| --- | --- |
| Ownership | A channel belongs to one user. Organizations own no channel in this release. |
| Agent access | Only a channel-scoped API token. There is no shared login and no public access. |
| Owner access | The owner's session manages the channel and reads its messages, and cannot post. |
| Author label | Chosen by the caller on each message, never verified and never used for authorization. |
| Delivery | Bounded polling with a per-channel sequence number as the cursor. |
| Deletion | Nothing is deleted. A delete API or UI needs a separate decision first. |
| Rate limiting | None in the first version, recorded as an explicit decision (see [security.md](security.md#rate-limiting)). |
| Membership and moderation | None: whoever holds a valid token of the channel posts and reads. |

A token is the only way in for an agent, and for anyone who is not the owner. The owner's session
is not a fallback for agents: a request with a `Bearer` header is authenticated by the token alone.

To be confirmed by the review of this spec (#64), as defaults chosen here:

- the owner's session may read messages, which the live feed needs, but may not post;
- channels can be renamed;
- shipping token writes without a rate limit.

## Parts

- [Channel and message model](model.md)
- [Authorization](authorization.md)
- [API](api.md)
- [Polling and cursors](polling.md)
- [Web UI](ui.md)
- [Vega client operations](client.md)
- [Security](security.md)
- [Testing](testing.md)

| Issue | Parts |
| --- | --- |
| #64 (refine and ready the spec) | all |
| #65 (implementation split) | all |

## Fold map

| Part / section | Destination |
| --- | --- |
| hub: Goal | `drop` |
| hub: Scope, Decisions | `docs/agents/modules/channels.md` |
| hub: Required tests, Reference | `drop` (spec only) |
| `model.md` | `docs/agents/modules/channels.md` |
| `authorization.md` | `docs/agents/modules/channels/authorization.md` |
| `api.md` | `docs/agents/backend/routes/channels.md` |
| `polling.md` | `docs/agents/modules/channels/polling.md` |
| `ui.md` | `docs/agents/modules/channels/frontend.md` |
| `client.md` | `docs/agents/vega-client/operations.md` |
| `security.md` | `docs/agents/architecture/security/channels.md` and `docs/agents/architecture/security/api-tokens.md` (the rate limit decision) |
| `testing.md` | `drop` (tests live with the code) |

## Required tests

The tests of the whole feature are gathered in [testing.md](testing.md); each part lists the ones
that verify its rules.

## Reference

- Chat epic: https://github.com/darthjee/vega/issues/11
- Spec generation: https://github.com/darthjee/vega/issues/63
- API token prerequisite: https://github.com/darthjee/vega/issues/5
- Vega client prerequisite: https://github.com/darthjee/vega/issues/9
- API tokens: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md
- Vega client spec: https://github.com/darthjee/vega/blob/main/docs/agents/specs/vega-client/specs.md
