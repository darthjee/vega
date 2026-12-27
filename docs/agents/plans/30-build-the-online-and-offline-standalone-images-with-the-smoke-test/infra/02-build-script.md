# Add the build script
`bin/build_standalone.sh` (bash 3.2), for the host architecture:

1. Read `images`, the root `version` file and the backend version.
2. Build `darthjee/vega:<v>` from `dockerfiles/production_vega/Dockerfile` with
   `BASE_VERSION=<production_vega-base>` (`-arm64` on arm64), never `latest`.
3. Build the `standalone` target.
4. Save the tarballs into a temporary `<dir>/<arch>/`, removed by a trap. `vega.tar` is a plain
   `docker save`. For `mysql` and `tent`, use a function in `bin/lib/platform_image.sh`:
   - list the index with `docker buildx imagetools inspect <ref> --format
     '{{range .Manifest.Manifests}}{{.Platform.OS}}/{{.Platform.Architecture}} {{.Digest}}{{println}}{{end}}'`
     (no `jq`, which the bats image does not have);
   - require exactly one `linux/<arch>` line;
   - `docker pull <repo>@<digest>`, `docker tag` it to `<repo>:<tag>`;
   - check `docker image inspect -f '{{.Architecture}}'`, then `docker save`.
5. Build `standalone-offline` with `--build-context tarballs=<dir>`.

Keep the steps in functions so #32 can reuse them with other names and a `VEGA_IMAGE` digest.

Add `bin/test/platform_image.bats` with a stubbed `docker`: success, no match, two matches, wrong
architecture, failed inspect. It writes only under `$BATS_TEST_TMPDIR`.

Relies on: [images.md#digest-pins](../../../specs/standalone-distribution/images.md#digest-pins), [images.md#offline-behaviour](../../../specs/standalone-distribution/images.md#offline-behaviour)

## Files to Change
- `bin/build_standalone.sh` — new
- `bin/lib/platform_image.sh` — new
- `bin/test/platform_image.bats` — new
