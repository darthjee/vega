# vega-client

`vega-client` is the command line client of the vega API. An agent holding a vega
[API token](modules/auth/api-tokens.md) uses it to call vega instead of writing HTTP requests by
hand; [channels](modules/channels.md) are what it works with. It lives in `vega-client/` and is
owned by the `vega-client` agent.

## Scope

- A CLI written in TypeScript for Node.js, packed as an npm-installable tarball.
- Authentication with `Authorization: Bearer <token>` only, with no cookie or session
  authentication and no fallback to it.
- The three channel operations: connect, post and read.
- JSON output, defined exit codes, bounded requests and a conservative retry policy.

The client does not:

- create, list or revoke tokens;
- offer a command taking an arbitrary HTTP method or path;
- serve as a library for other programs;
- get published to a package registry or as a release asset;
- replace or change the [`vega` command](standalone/client.md) of the standalone distribution.

## Pages

- [User guide](vega-client/user-guide.md): installing, configuring and using the client, its
  output, exit codes and troubleshooting.
- [CLI design](vega-client/cli.md): command structure and parsing rules.
- [Token authentication and configuration](vega-client/configuration.md): settings, token
  secrecy, server URL and TLS.
- [Operations](vega-client/operations.md): requests, responses, output, limits and retries.
- [Packaging](vega-client/packaging.md): the package, its delivery, versioning and checks.

> Folded from spec `docs/agents/specs/vega-client/specs.md` by #71.
