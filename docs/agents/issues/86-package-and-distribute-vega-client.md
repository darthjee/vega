**Spec hub:** [docs/agents/specs/vega-client/specs.md](docs/agents/specs/vega-client/specs.md)

## Context

Package the completed `vega-client` CLI as a locally buildable, installable npm tarball. Follow [`packaging.md`](docs/agents/specs/vega-client/packaging.md); registry publication and release automation are explicitly out of scope.

## Scope

Create the independent root `vega-client/` package and its build/test/CI setup. Define package metadata, compile the TypeScript at pack time, include only compiled output and the package README, and prove installation from the generated tarball. Add the `vega-client` specialist agent and project documentation references required by the spec. No registry publication, credentials, release assets, API changes or standalone `vega` changes.

## Acceptance criteria

- `vega-client/package.json` uses package name `vega-client`, ES modules, executable `vega-client` targeting compiled output, Node.js `>=22`, independent semver starting at `0.1.0`, `private: true`, and `UNLICENSED`.
- The prepack/build flow compiles TypeScript so `npm pack` from missing or stale compiled output produces a current tarball. The installed package needs no compiler and has no runtime dependencies; HTTP and argument parsing use Node.js facilities.
- The tarball contains only compiled output and the package README, with no TypeScript sources, specs or environment files.
- A clean Node.js 22 container can install the tarball and run `vega-client --version`; the command reports the package's version.
- Upgrade by installing a newer tarball replaces the previous version, and global uninstall removes the executable.
- Development dependencies use Yarn; build, lint, tests, and packing/install checks run through the project's Docker Compose service and are included in CircleCI on every push. Do not run project tooling directly on the host.
- Add the new specialist agent and update `AGENTS.md`, the architect's agent table, and the folder-structure documentation as specified.
- Tests verify pack contents, stale/missing-output compilation, clean installation, version output, upgrade and uninstall without publication credentials or a registry.

## Dependencies

Blocked by #84 (CLI entry point and package behavior) and #85 (channel operations). The user guide (#72) remains separate and must wait for all implementation issues. The fold issue (#71) also waits for all implementation issues and the guide.

## Owner

`infra` for Docker/CI and packaging integration; `vega-client` specialist for package/build work.


## Current state

`vega-client/` already exists, with the CLI and the channel operations (#84 and #85, both merged): `package.json` (name, ES modules, version `0.1.0`, `private`, `UNLICENSED`, `engines.node`, no runtime dependencies), `src/`, `tests/`, the `vega_client_tests` Compose service and the `vega_client_tests` and `vega_client_checks` CircleCI jobs. This issue only adds what is missing:

- `bin`, `files` and the `prepack` script in `package.json`;
- the package README (`vega-client/README.md`);
- the packing and install checks, locally and in CircleCI;
- the `vega-client` specialist agent and the documentation references.

## Edge cases

- `tsc` does not delete output of removed or renamed sources, so the pack flow must empty `dist/` before compiling.
- `npm pack` runs `prepack` with the local compiler, so development dependencies must be installed (through Docker Compose) before packing.
- The compiled entry point reads `../package.json` to print the version, so it must keep working from the installed package layout.
- The installed `vega-client` command must be directly executable (shebang kept in the compiled entry point).
- The existing end-to-end spec (`tests/executable.spec.ts`) builds into `dist/` during `yarn test`, so checks that empty or stale `dist/` must not share that directory with a running test suite.

## Testing strategy

Add automated checks for each point of the "Required tests" of `packaging.md`, without registry access or credentials: tarball contents, packing from missing and from stale `dist/`, install into a clean Node.js 22 container, `--version`, upgrade with a newer tarball, and global uninstall. The existing suites stay as they are.

## Backward compatibility

No API, backend, frontend or standalone `vega` change. The behavior of the CLI does not change, so the version stays `0.1.0`.

## Security and performance

The tarball is limited by an allow list, so no sources, specs or environment files can leak into it. No token, credential or secret is needed to build, pack or test. Runtime performance is not affected.

## Autonomous decisions

- **Scope boundaries:** only the missing packaging pieces listed in "Current state"; the existing package setup is reused, not recreated (the CLI work already created it).
- **Tarball contents:** an allow list (`files`) with `dist/`, plus the `README.md` and `package.json` that npm always includes; `package.json` is part of any npm tarball and is not a violation of "compiled output and README only".
- **Executable:** `bin.vega-client` points at `dist/main.js`, the compiled entry point already produced by the build.
- **Package README:** a short README with purpose, supported runtime, building, install, upgrade and removal; the full user guide stays in #72 (assumption: smallest text that satisfies the tarball contents).
- **Stale output:** `prepack` empties `dist/` and then compiles, using only Node.js or the existing toolchain, with no new dependency (assumption: smallest change that keeps tarballs current).
- **Clean container check:** install the packed tarball in a pinned Node.js 22 image that has no checkout dependencies installed, run through a Docker Compose service locally and a CircleCI job on every push (assumption: keeps the "clean container" criterion separate from the development container).
- **Release chain:** the new checks are not added to the `requires` of release jobs (the client has no release asset, and the current client jobs are not required by them).
- **Specialist agent:** `.claude/agents/vega-client.md` owns `vega-client/`; Docker Compose and CircleCI stay with `infra`.
- **Documentation:** update `AGENTS.md`, the architect's agent table and `docs/agents/folder-structure.md` (also removing its "packaging is not implemented yet" note); the spec itself is folded later by #71.
- **Packing checks isolation:** the stale/missing-output and upgrade checks work on a temporary copy of the package and run apart from the Jest suite, so they neither race it nor modify the checkout (assumption: smallest way to keep the existing suite unchanged).
- **Upgrade check version:** the newer tarball is packed from that temporary copy with a raised version; the committed version stays `0.1.0` (the CLI behavior does not change).
- **Tarball handoff in CircleCI:** one job packs the tarball and passes it through the workspace to the job that installs it in a fresh Node.js 22 container (assumption: simplest way to keep the install free of checkout dependencies).
- **Check ownership:** scripts and specs under `vega-client/` belong to `vega-client`; the Compose service, CircleCI jobs and any `Makefile` target belong to `infra`.
- **Alternative solutions:** not applicable (the spec fixes a locally built npm tarball; registry publication and release assets are out of scope).
