# Release darthjee/vega

`bin/release_vega.sh`: credentials, tag check, login. If `darthjee/vega:<v>` exists, record its digest and stop. Otherwise set up the builder and, for `amd64` and `arm64`:

```bash
docker buildx build --platform linux/$arch -f dockerfiles/production_vega/Dockerfile \
  --build-arg BASE_VERSION=$(base_version production_vega-base $arch) --provenance=false \
  --output type=image,name=darthjee/vega,push-by-digest=true,name-canonical=true,push=true \
  --metadata-file <file> .
```

Read `containerimage.digest` from each metadata file, join both with `docker buildx imagetools create -t darthjee/vega:<v> darthjee/vega@<amd64> darthjee/vega@<arm64>`, inspect the result and write `release/vega.digest`. Do not push per-arch tags, and do not move `latest` here.

Tests: skip without credentials, mismatch fails before any push, each arch gets its own base version, an existing tag is not pushed and its digest is reused, an inspect error fails.

Relies on: [application.md, Release image](../../../specs/standalone-distribution/application.md#release-image)

## Files to Change
- `bin/release_vega.sh` — new
- `bin/test/release_vega.bats` — new
