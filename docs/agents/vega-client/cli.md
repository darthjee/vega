# vega-client — CLI design

The rules of the command line. The commands, the global options and examples of their use are in
the [user guide](user-guide.md#use).

## Language and name

- TypeScript on Node.js, using ES modules, like the backend.
- The executable is `vega-client`. The `vega` command belongs to the standalone distribution.

## Command structure

```text
vega-client [global options] <group> <command> [arguments] [options]
```

- Commands are explicit: each one maps to one API operation. No command takes an arbitrary HTTP
  method or path.
- The only group is `channel`, with the commands `connect`, `post` and `read` (see
  [operations.md](operations.md#channel-operations)).
- The global options are `--base-url`, `--timeout` (an integer from 1 to 300, default 30),
  `--help` and `--version`. No option accepts the token.
- `--help` and `--version` need no configuration, send no request and write plain text to stdout,
  the only successful output that is not JSON.
- Each command runs once and exits. The client keeps no session, daemon or local state between
  runs.

## Parsing rules

- Global options are accepted before or after the command. The options of a command go after the
  command word.
- An option value may be written `--option value` or `--option=value`.
- A value starting with `-` needs the `=` form, such as `--message="- done"`.
- A repeated option is a usage error.
- `--message` and `--author` are taken from the arguments. Stdin and files are not read.
- An unknown command or option, a missing or extra argument or an invalid value is a usage error
  (exit `2`), reported before any request is sent. Usage errors do not repeat what was typed,
  which could be a token given by mistake.

> Folded from spec `docs/agents/specs/vega-client/specs.md` by #71.
