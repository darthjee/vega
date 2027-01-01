# Packaging and distribution

## Location and ownership

- The package lives in a new root folder, `vega-client/`, independent of `backend/` and
  `frontend/`.
- It is owned by a new `vega-client` specialist agent, added with the folder. The implementation
  also adds both to `AGENTS.md`, the architect's agent table and the folder structure page.

## Package

| Field | Value |
| --- | --- |
| Name | `vega-client` |
| `type` | `module` |
| `bin` | `vega-client`, pointing at the compiled entry point |
| `engines.node` | `>=22` |
| `version` | Own semantic version, starting at `0.1.0` |
| `private` | `true`, which blocks accidental publication |
| `license` | `UNLICENSED`, as the backend |
| `scripts.prepack` | Compiles the TypeScript |
| Published files | Compiled output and the package readme only |

- The supported runtime is Node.js 22 or later, on Linux and macOS.
- TypeScript is compiled at build time; the installed package needs no compiler.
- HTTP and argument parsing use what Node.js provides, so there are no runtime dependencies.

## Delivery

The user builds the tarball from a checkout of the repository, with `npm pack` run through the
`docker-compose` service for `vega-client/`, then installs it. `npm pack` compiles the TypeScript
before packing (the `prepack` script), so the tarball never holds missing or stale compiled output.

The first release has no registry publication and no release asset. Publishing to a registry, its
credentials, the availability of the name there and release automation are out of scope.

## Versioning

The client has its own semantic version in `vega-client/package.json`, starting at `0.1.0` and
independent of the vega release tags. `vega-client --version` prints it. The version is raised by
the change that alters the behavior of the client.

## Install, upgrade and removal

Install the tarball with npm:

```bash
npm install -g ./vega-client-<version>.tgz
vega-client --version
```

To upgrade, build and install the newer tarball in the same way. To remove the client:

```bash
npm uninstall -g vega-client
```

## Development

Development dependencies are managed with yarn. Build, lint and tests run through a `docker-compose` service for `vega-client/`, never on the host,
and run in CircleCI on every push.

## Required tests

- The packed tarball installs in a clean Node.js 22 container and `vega-client --version` runs.
- The tarball holds no sources, specs or environment files.
- `npm pack` on a checkout with missing or stale compiled output produces a tarball with the
  current compiled output.
- `--version` prints the version of `vega-client/package.json`.
- Installing a newer tarball replaces the older version, and `npm uninstall -g vega-client` removes
  the executable.

## Reference

- Spec generation: https://github.com/darthjee/vega/issues/67
- Refinement: https://github.com/darthjee/vega/issues/68
- Folder structure: https://github.com/darthjee/vega/blob/main/docs/agents/folder-structure.md
