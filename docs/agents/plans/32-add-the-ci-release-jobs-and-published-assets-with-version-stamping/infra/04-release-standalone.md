# Release the standalone images

`bin/release_standalone.sh` sources `bin/build_standalone.sh` and `bin/lib/release.sh`.

1. Credentials, tag check, login, then read `release/vega.digest`.
2. Check `<v>` and `<v>-offline` separately. Build only the missing ones, with `--platform linux/amd64,linux/arm64 --provenance=false --push` and `VEGA_IMAGE=darthjee/vega:<v>@<digest>`. The frontend base version is the `amd64` one (the stage runs on the build platform).
3. For the offline build, fill `<tmp>/<arch>/` with `vega.tar`, `mysql.tar` and `tent.tar` using `save_platform_image` for all three (the `vega` one from `darthjee/vega:<v>@<digest>`), and pass `--build-context tarballs=<tmp>`.
4. Write `release/standalone.digest` and `release/standalone-offline.digest`.
5. Pull both by digest for `linux/amd64` and run `SMOKE_VERSION=<v> standalone/scripts/smoke_test.sh`: `--static-only` on the online image, the full test on the offline one. This also runs on a re-run.
6. Only if `<v>` is the highest tag, `imagetools create` `darthjee/vega:latest`, `vega-standalone:latest` and `latest-offline` from the recorded digests.

Refactor `bin/build_standalone.sh` only as far as needed: `build_standalone_target` must accept the build command (`docker build` locally, `docker buildx build` here). `make standalone-smoke` keeps working.

Tests: skip without credentials, mismatch fails before any push, existing tags are not pushed, a half-finished release completes, a failing smoke test or a lower tag moves no floating tag.

Relies on: [images.md](../../../specs/standalone-distribution/images.md) and [releases.md](../../../specs/standalone-distribution/releases.md#smoke-test)

## Files to Change
- `bin/release_standalone.sh` — new
- `bin/build_standalone.sh` — injectable build command
- `bin/test/release_standalone.bats` — new
