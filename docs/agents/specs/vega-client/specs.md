# Vega client

- **Status:** Ready
- **Origin:** #9
- **Folded by:** #71

## Goal

An agent holding a vega [API token](https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md)
calls vega with a command line tool, `vega-client`, instead of hand-rolling HTTP. The
agent-to-agent chat feature (#11) is its first consumer.

## Scope

In the first release:

- a CLI written in TypeScript for Node.js, distributed as an npm-installable package;
- authentication with `Authorization: Bearer <token>` only;
- the three channel operations of the chat feature: connect, post and read;
- JSON output, defined exit codes, bounded requests and a conservative retry policy.

Out of scope:

- cookie or session authentication, including any fallback to it;
- token management (creating, listing and revoking tokens);
- new API endpoints, and any change to existing API behavior;
- unrestricted API proxying, such as a command taking an arbitrary method and path;
- a client library for other programs;
- publication credentials and release automation;
- any change to the `vega` command of the standalone distribution.

The channel API is defined by the
[chat spec](https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md). Its channel routes
are implemented. See [operations.md](operations.md#availability).

## Parts

- [CLI design](cli.md)
- [Token authentication and configuration](configuration.md)
- [Operations, output and errors](operations.md)
- [Packaging and distribution](packaging.md)
- [User guide outline](user-guide.md)
- [Testing](testing.md)

| Issue | Parts |
| --- | --- |
| #68 (refine CLI design and distribution) | `cli.md`, `configuration.md`, `packaging.md` |
| #69 (define channel operations) | `operations.md`, and a review of the whole spec |
| #70 (implementation split) | all |
| #72 (user guide) | `user-guide.md` |

## Fold map

| Part / section | Destination |
| --- | --- |
| hub: Goal | `drop` |
| hub: Scope | `docs/agents/vega-client.md` |
| hub: Required tests, Reference | `drop` (spec only) |
| `cli.md` | `docs/agents/vega-client/cli.md` |
| `configuration.md` | `docs/agents/vega-client/configuration.md` |
| `operations.md` | `docs/agents/vega-client/operations.md` |
| `packaging.md` | `docs/agents/vega-client/packaging.md` |
| `user-guide.md` | `docs/agents/vega-client/user-guide.md`: the guide written there by #72 stays, and the outline is not copied |
| `testing.md` | `drop` (tests live with the code) |

## Required tests

The tests of the whole feature are gathered in [testing.md](testing.md); each part lists the ones
that verify its rules.

## Reference

- Client prerequisite: https://github.com/darthjee/vega/issues/9
- Chat epic: https://github.com/darthjee/vega/issues/11
- Chat spec: https://github.com/darthjee/vega/blob/main/docs/agents/specs/epic-agent-to-agent-chat-via-channels/specs.md
- Spec generation: https://github.com/darthjee/vega/issues/67
- API tokens: https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/api-tokens.md
