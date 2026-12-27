**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description
Users need a single command, `vega`, that runs the standalone instance, plus an installer that puts it on `PATH`. The client wraps the `vault` CLI and must stay compatible with bash 3.2 on Linux and macOS. It may call `docker` only to read state (`info`, `version`, `volume inspect`, `inspect`); every change goes through `vault`.

This issue implements part of the spec for #15. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins. Where "Decisions" below adds to the hub, the same pull request updates the hub.

**Implements:** [client.md](docs/agents/specs/standalone-distribution/client.md)

## Problem
The standalone images have no client or installer: a user would have to call `vault` by hand and manage secrets, pinning and the data version guard alone.

## Expected Behavior
- Every command and error-table row in `client.md` has a bats test.
- File modes are `600` for `vega.env` and `700` for `~/.vega`.
- Client output never prints a secret.
- The bats suite passes on bash 3.2 and on current bash through `make`.
- `client.md` records the additions above.
- The manual run is reported in the pull request.

## Solution
### What to do

- Add `standalone/bin/vega` with `up [--offline] [-p PORT] [--bind ADDRESS] [-f]`, `down`, `logs [-f]`, `status`, `help` and `version`, following the command table in `client.md`.
- Secrets: on the first `up`, write `VEGA_SECRET_KEY`, `VEGA_MYSQL_PASSWORD` and `VEGA_MYSQL_ROOT_PASSWORD` to `~/.vega/vega.env` atomically with mode `600`. Never rewrite an existing file. Refuse keys `VEGA_COOKIE_SECURE`, `VEGA_IMAGE`, `TENT_IMAGE`, `MYSQL_IMAGE` and `COMPOSE_*`.
- Pass `FRONTEND_BASE_URL` and `VEGA_COOKIE_SECURE` on every `up`, as in "Cookie mode and base URL". Never pass `false`.
- Data version guard through `~/.vega/data-version`, as in "Data version guard".
- Add `standalone/config.example` and parse it as `key=value`, never sourced, with the precedence flag, then file, then default.
- Add `standalone/install.sh`, which checks the OS and Docker, downloads the `vega` asset of its own version into `~/.local/bin`, installs the pinned `vault` CLI when needed, and never uses `sudo`.
- Add the bats suite with stubbed `docker`, `vault`, `curl` and `openssl`.

### Scope

- A single issue, not an Epic. The installer may be a separate commit in the same pull request.
- All files are under `standalone/` (owner: `standalone`). The bats `make` targets and CI jobs already exist.
- Out of scope: release jobs and published assets, digest stamping and changes to `scripts/bump_version.sh` (#32); `update`, `reset`, `configure`, `diagnose`, completion; permanent docs (#16).

### Stamp contract with #32

Each line starts at column 0, in exactly this form, and is read as text:

- `standalone/bin/vega`: `VEGA_VERSION="x.y.z"`, `VEGA_IMAGE_DIGEST=""` and `VEGA_IMAGE_DIGEST_OFFLINE=""`. The digests stay empty in the repository.
- `standalone/install.sh`: `VEGA_VERSION="x.y.z"`. The `VEGA_VERSION` override is read before this line.

The initial version is the one in `backend/package.json`. `client.md` records these lines so #32 reads them from the hub.

The image reference is `darthjee/vega-standalone:<v>[-offline]`, with `@<digest>` appended when the matching digest is set.

### Implementation approach

- One client file that sources nothing, written fresh for vega's smaller command set, borrowing patterns from Kerghan's client (parsing, atomic write, image comparison). It ends with a `BASH_SOURCE` guard so tests can source it.
- Exit codes: `0` success, `1` failure or refusal, `2` usage error (unknown command or option, missing command, bad flag value). Errors and hints go to stderr.
- `vault` is always run from `~/.vega`, with `--name vega`.
- The client requires `vault` 0.4.0 or newer, the first with `--log-opt`. `up` reads `vault version` and, on an older one, refuses before any side effect with a hint to upgrade (addition to the error table of `client.md`). The installer installs `vault` only when it is missing; when an older one is on `PATH`, it warns and gives the upgrade command.
- `up` gives the outer container the log limits of `inner-stack.md`: `--log-driver json-file --log-opt max-size=10m --log-opt max-file=5`.

### `up` behaviour and edge cases

- Recreate (`vault down`, then `vault up`), printing the reason, when the running container differs in image, port, bind, `VEGA_COOKIE_SECURE` or `FRONTEND_BASE_URL`. The last one is an addition to `client.md`.
- Same image: equal references, or the running one has no digest and the wanted one has the same tag. A state that `docker inspect` cannot read counts as different. A foreign image is recreated with a warning.
- Changes to `runtime` or `stop-timeout`, or to other variables in `vega.env`, apply only on the next creation. The "already running" message says to run `vega down` then `vega up` to apply `vega.env` changes.
- `FRONTEND_BASE_URL` set in `vega.env` reaches the container through `--env-file`, so it is not passed again with `-e`.
- A stopped instance needs no special handling: `vault up` removes and recreates it.
- An existing `vega.env` missing any of the three secrets is refused, naming the missing keys (addition to `client.md`).
- `~/.vega` is set to mode `700` on every `up`, since the user may have created it to copy `config.example`.
- The guard compares versions numerically. A malformed `data-version` is refused with a hint. A non-version tag on the running image leaves only the marker to decide.
- With `-f`, the URL is printed before `vault up`, which blocks.
- On Linux, when the Engine version cannot be read, the warning for Engines older than 28 is skipped.

### Other commands

- `down` reads the config for `stop-timeout`; a bad config fails it, as in the spec.
- `logs` and `status` do not read the config.
- `status` on a missing or stopped instance prints `vault status` and exits `0`, skipping the services and health probe. The probe uses the published port and bind read from the container, has a timeout, checks `"app":"vega"` and never prints the response body.

### Compatibility

This is the first version, so nothing existing breaks. Later versions must keep reading: the keys of `vega.env` (only appended), the config keys (unknown ones warn), `data-version` (one `x.y.z` line), the stamp lines, the installer variables `VEGA_VERSION` and `VEGA_INSTALL_DIR`, and the asset names.

### Security

- `vega.env`, `config` and `data-version` are parsed as text, never sourced or evaluated.
- Secrets are never passed as arguments to `vault` or printed.
- The installer downloads over HTTPS to a temporary folder, never pipes a download into `bash`, writes to the install folder with one `mv -f`, and runs everything from a function called on the last line.
- `security` reviews the pull request, read-only.

### Testing

- All client and installer tests go in `standalone/test/docker_free/`, so `make standalone-tests-bash32` runs them. Stubs and helpers go in other folders under `standalone/test/`, with a temporary `HOME`.
- Stubs log their arguments one per entry, so tests assert the exact `vault` call, and take their behaviour from variables. Tests read the version from the script.
- Tests cover every command, every error-table row, each recreate reason, the no-op, the log limits, an old `vault`, the guard cases, config parsing, the refusals above and the installer cases listed in `client.md`.
- A test keeps the client's and installer's `VEGA_VERSION` equal to each other; a test keeps the installer's Vault version equal to the `vault` entry of the root `images` file (moved from #30).
- One manual run against the locally built offline image of #30, tagged as `darthjee/vega-standalone:<v>-offline`: `up --offline`, `status`, `down`, `up --offline`. The result is reported in the pull request.

### Dependencies

- #29 (closed): the `standalone` agent, inner compose stack and `images` pin file.
- #30: the standalone image, needed for the manual run.

## Benefits
One command runs vega, with secrets generated once and older clients kept away from newer data.
