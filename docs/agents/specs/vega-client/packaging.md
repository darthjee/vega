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
| Published files | Compiled output and the package readme only |

- The supported runtime is Node.js 22 or later, on Linux and macOS.
- TypeScript is compiled at build time; the installed package needs no compiler.
- HTTP and argument parsing use what Node.js provides, so there are no runtime dependencies.

## Install

The package is installed with npm, from the tarball that `npm pack` produces:

```bash
npm install -g ./vega-client-<version>.tgz
vega-client --version
```

Publishing to a registry, its credentials, the availability of the name there and release
automation are out of scope. #68 reviews how the package is delivered and versioned.

## Development

Build, lint and tests run through a `docker-compose` service for `vega-client/`, never on the host,
and run in CircleCI on every push.

## Required tests

- The packed tarball installs in a clean Node.js 22 container and `vega-client --version` runs.
- The tarball holds no sources, specs or environment files.

## Reference

- Spec generation: https://github.com/darthjee/vega/issues/67
- Refinement: https://github.com/darthjee/vega/issues/68
- Folder structure: https://github.com/darthjee/vega/blob/main/docs/agents/folder-structure.md
