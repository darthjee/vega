**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

The first draft of the spec proposes how the CLI is built and shipped. These decisions need their own review with the requester, who asked to give guidance on building the client properly.

This issue refines the spec for #9. The spec hub is the path in this issue's `**Spec hub:**` pointer. Read the hub first; it is the source of truth.

## What to do

- Refine the part or parts named below, in place, in the hub's directory:

- CLI design: commands, flags, output, exit codes, language and command name.
- Token authentication and configuration, including how the token is supplied without leaking it.
- Packaging, distribution and versioning.

- Keep the hub's `## Fold map` in step with the changes: every part or section keeps a destination, or `drop`.
- If this is the enhancement that closes last, set the hub's `Status` to `Ready`. Leave it `Drafting` otherwise.

## Acceptance criteria

- The named parts are refined and consistent with the rest of the hub.
- The `## Fold map` still covers every part and section.
- The hub's `Status` is `Ready` only once the last enhancement has closed.

## Dependencies

Blocked by the generation issue.

## Refinement to apply

The hub and its parts already exist, so the work is to edit `cli.md`, `configuration.md` and `packaging.md` in place. The current proposals are confirmed, and the gaps below are filled.

`cli.md`:

- Keep TypeScript on Node.js with ES modules, the name `vega-client`, the explicit `<group> <command>` structure and the current global options.
- State the parsing rules: global options are accepted before or after the command; an option value may be written `--option value` or `--option=value`; a value starting with `-` needs the `=` form; a repeated option is a usage error.
- `--message` and `--author` are passed as arguments; reading them from stdin or a file is not in the first release.
- Keep the channel command syntax provisional. It belongs to #69.

`configuration.md`:

- Keep `VEGA_API_TOKEN` as the only token source, with no token option, file or stdin input.
- Show how to set the token without leaving it in shell history (for example `read -rs VEGA_API_TOKEN && export VEGA_API_TOKEN`), and note that child processes inherit the variable.
- Define loopback hosts as `localhost`, `127.0.0.0/8` and `::1`.
- State that TLS certificates are always verified, with no option to skip it, and that verification stays on even when `NODE_TLS_REJECT_UNAUTHORIZED=0` is set in the environment; a private certificate authority is added through Node's own `NODE_EXTRA_CA_CERTS`.
- State that HTTP proxy environment variables are not supported in the first release.

`packaging.md`:

- Keep the `vega-client/` folder, its specialist agent, Node.js 22 or later on Linux and macOS, and no runtime dependencies.
- Delivery: the user builds the tarball from a checkout of the repository with `npm pack` through `docker-compose`, then installs it. No registry publication and no release asset in the first release.
- State that `npm pack` compiles the TypeScript before packing (a `prepack` script), so the tarball never holds missing or stale compiled output.
- Versioning: the client has its own semantic version in `vega-client/package.json`, starting at `0.1.0`, independent of the vega release tags; `--version` prints it. The version is raised by the change that alters the client's behavior.
- Mark the package `private` (blocks accidental publication) and `UNLICENSED`, as the backend does, and manage development dependencies with yarn.
- Document upgrade (install the newer tarball) and removal (`npm uninstall -g vega-client`).

Add to the `Required tests` of each part the tests for the rules above, and keep `testing.md` consistent.

## Scope

- In scope: the three parts above, plus the edits in other parts needed to stay consistent with them. The output and exit code rules in `operations.md` are confirmed as they are.
- Out of scope: the channel operations and their API contracts (#69), publication credentials, release automation and any code.
- The `## Fold map` needs a change only if a part or section is added, renamed or removed.
- The hub's `Status` stays `Drafting`, because #69 closes last.

## Autonomous decisions

- **Scope boundaries:** refine `cli.md`, `configuration.md` and `packaging.md`; channel operations stay with #69 (declared by the issue and the hub's issue table).
- **Missing hub:** nothing to create; the hub and its parts now exist, delivered by #67, which settles the owner's answer "Create the hub as part of this issue" (existing repository state).
- **Requester review:** proceed with the defaults declared in #67 and record the remaining choices as reviewable; the owner was told these defaults would be applied and answered without changing them, and no other guidance is recorded (assumption: a spec is easy to revise while nothing is implemented).
- **Language, form and command name:** TypeScript/Node.js CLI named `vega-client` (declared by #9, #67 and the hub).
- **Alternative solutions:** a client library, reuse of the frontend's cookie client and an arbitrary-request command stay rejected (declared by the hub and #67).
- **Command parsing:** the parsing rules listed for `cli.md`, using what Node.js provides (assumption: the smallest rules that leave no ambiguity).
- **Message input:** arguments only, no stdin or file (assumption: smallest scope).
- **Output and exit codes:** unchanged (existing spec).
- **Token supply:** `VEGA_API_TOKEN` only (declared by #67).
- **Edge cases:** loopback definition and no proxy variable support (assumption: smallest scope, can be added later).
- **Delivery:** tarball built from the repository, no registry or release asset (assumption: smallest scope; publication credentials and release automation are out of scope).
- **Versioning:** independent semantic version starting at `0.1.0` (assumption: the client is installed apart from the vega release and is easy to realign later).
- **Backward compatibility:** additive only; the API and the standalone `vega` command do not change (declared by #67).
- **Testing strategy:** Jest through `docker-compose`, mocked server and packed tarball install, extended for the new rules (existing spec).
- **Performance and security:** keep the current time, size and retry bounds; TLS verification cannot be disabled (assumption: the option that does not weaken security).
- **TLS environment override:** the client ignores `NODE_TLS_REJECT_UNAUTHORIZED=0` (follows from "certificates are always verified" in this issue).
- **Build before packing:** `npm pack` compiles first, through a `prepack` script (assumption: smallest way to make the tarball delivery reliable).
- **Folder ownership:** `vega-client/` belongs to a new `vega-client` specialist agent, added with the folder (declared by the hub's `packaging.md`).

## Follow-ups

- #9 says the requester wants to give guidance on building the client. The choices marked as assumptions above are the ones to review; a trusted comment can revise any of them.
- The chat spec (#11) is now `Ready` and has a `client.md` that maps the operations to its API, so `operations.md` is out of date where it says that spec does not exist. #69 should consume it.
