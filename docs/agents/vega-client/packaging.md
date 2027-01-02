# vega-client — packaging and distribution

Installing, upgrading and removing the client is described in the [user guide](user-guide.md#install).

## Location

The package lives in the root folder `vega-client/`, independent of `backend/` and `frontend/`,
and is owned by the `vega-client` agent.

## Package

| Field | Value |
| --- | --- |
| Name | `vega-client` |
| `type` | `module` |
| `bin` | `vega-client`, pointing at the compiled entry point |
| `engines.node` | `>=22` |
| `private` | `true`, which blocks accidental publication |
| `license` | `UNLICENSED`, as the backend |
| `scripts.prepack` | Removes the previous output and compiles the TypeScript |
| Published files | The compiled output, the package readme and `package.json` |

- The supported runtime is Node.js 22 or later, on Linux and macOS.
- TypeScript is compiled at build time; the installed package needs no compiler.
- HTTP and argument parsing use what Node.js provides, so there are no runtime dependencies.

## Delivery

The user builds the tarball from a checkout of the repository with `npm pack`, run through the
`vega_client_tests` service of `docker-compose`, then installs it. The `prepack` script keeps the
tarball free of missing or stale compiled output. There is no registry publication and no release
asset.

## Versioning

The client has its own semantic version in `vega-client/package.json`, independent of the vega
release tags. `vega-client --version` prints it. The version is raised by the change that alters
the behavior of the client.

## Development and checks

- Development dependencies are managed with yarn. Build, lint and tests run through the
  `vega_client_tests` service, never on the host, and in CircleCI on every push.
- `vega-client/packaging/check_pack.mjs` checks what `npm pack` produces, and
  `check_install.sh` installs, upgrades and removes the tarball in a clean Node.js 22 image
  (the `vega_client_install` service). CircleCI runs both.

> Folded from spec `docs/agents/specs/vega-client/specs.md` by #71.
