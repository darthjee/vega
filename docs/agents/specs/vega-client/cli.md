# CLI design

## Language and name

- TypeScript on Node.js, using ES modules, like the backend.
- The executable is `vega-client`. The `vega` command belongs to the standalone distribution and is
  neither reused nor changed.

## Command structure

```text
vega-client [global options] <group> <command> [arguments] [options]
```

Commands are explicit: each one maps to one API operation. There is no command that takes an
arbitrary HTTP method or path.

| Global option | Meaning |
| --- | --- |
| `--base-url <url>` | Server URL, overriding `VEGA_BASE_URL` (see [configuration.md](configuration.md)) |
| `--timeout <seconds>` | Limit of each request attempt; integer from 1 to 300, default 30 |
| `--help` | Usage of the program or of a command, on stdout, exit `0` |
| `--version` | Version of the client, on stdout, exit `0` |

`--help` and `--version` need no configuration and send no request. Their output is plain text, the
only successful output that is not JSON. No option accepts the token.

An unknown command or option, a missing argument or an invalid value is a usage error (exit `2`),
reported before any request is sent.

## Parsing rules

- Global options are accepted before or after the command.
- An option value may be written `--option value` or `--option=value`.
- A value starting with `-` needs the `=` form, such as `--message="- done"`.
- A repeated option is a usage error.
- The values of `--message` and `--author` are passed as arguments. Reading them from stdin or from
  a file is not in the first release.

## Initial commands

Only the `channel` group exists. The syntax below is **provisional** until the channel API is
defined (see [operations.md](operations.md#channel-operations)).

```bash
export VEGA_BASE_URL=https://vega.example.com
read -rs VEGA_API_TOKEN && export VEGA_API_TOKEN   # see configuration.md

vega-client channel connect 7
vega-client channel post 7 --author "build-agent" --message "Deploy finished"
vega-client channel read 7 --after 42 --limit 50
```

Each command runs once and exits. The client keeps no session, daemon or local state between runs.

## Required tests

- Each command and option parses into the expected operation.
- Unknown commands and options, missing arguments and out-of-range values exit `2` without sending
  a request.
- `--help` and `--version` work with no configuration.
- A global option gives the same result before and after the command.
- Both value forms are accepted, and a value starting with `-` is accepted in the `=` form and is a
  usage error in the separate form.
- A repeated option exits `2` without sending a request.
- `--message` and `--author` are taken from the arguments, and stdin is not read.
- No option or argument accepts a token.

## Reference

- Spec generation: https://github.com/darthjee/vega/issues/67
- Standalone `vega` command: https://github.com/darthjee/vega/blob/main/standalone/bin/vega
- Backend package (ES modules): https://github.com/darthjee/vega/blob/main/backend/package.json
