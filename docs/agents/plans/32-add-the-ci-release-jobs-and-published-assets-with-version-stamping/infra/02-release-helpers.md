# Shared release helpers

Add `bin/lib/release.sh` (sourced, bash 3.2):

- **credentials**: without `DOCKER_HUB_USERNAME` or `DOCKER_HUB_PASSWORD`, print that publishing is skipped, write the marker `release/skipped` and exit `0`. This runs first in all three scripts.
- **tag check**: `CIRCLE_TAG` is `x.y.z` and equals the `backend/package.json` version (`backend_version`) and the stamps of `standalone/bin/vega` and `install.sh`.
- **login**: `docker login --password-stdin`.
- **builder**: run the `binfmt` pin with `--privileged --install all`, then `docker buildx create --use --driver docker-container --driver-opt image=<buildkit pin>`.
- **existing digest**: `docker buildx imagetools inspect <ref> --format '{{.Manifest.Digest}}'`. Success prints the digest; an error saying "not found" means absent; any other error fails.
- **digest files**: write and read `release/<name>.digest`, failing unless the value is `sha256:<64 hex>`.
- **highest tag**: `git fetch --tags` (failure is fatal), keep `x.y.z` tags only, compare field by field numerically (`sort -t. -k1,1n -k2,2n -k3,3n`).

Put reusable stubs for `docker`, `git`, `gh` and `curl` under `bin/test/stubs/`, logging their calls as `standalone/test/stubs` does.

Relies on: [releases.md, Order inside the release](../../../specs/standalone-distribution/releases.md#order-inside-the-release) and [Repeated releases](../../../specs/standalone-distribution/releases.md#repeated-releases)

## Files to Change
- `bin/lib/release.sh` — new
- `bin/test/release_lib.bats`, `bin/test/stubs/` — new
- `.gitignore` — add `release/`
