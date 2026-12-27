# Publish the assets

`bin/release_standalone_assets.sh`: credentials, then `GITHUB_TOKEN` (missing is fatal), tag check, and both standalone digests (missing or malformed is fatal). In a temporary folder, copy `vega`, `install.sh` and `config.example`, stamp `VEGA_IMAGE_DIGEST` and `VEGA_IMAGE_DIGEST_OFFLINE` in the copy (each empty line present exactly once before, filled after), and write `SHA256SUMS` with bare names.

If `gh release view <v>` fails, `gh release create <v> --verify-tag --title <v> --notes "vega <v>"`, adding `--latest=false` unless `<v>` is the highest tag; "already exists" is accepted. Then `gh release upload <v> ... --clobber`. An existing release keeps its flags and notes.

Tests: stamped digests, repository client unchanged, checksums match the stamped client, missing digest or token fails, `--latest=false` for a lower tag, a re-run uploads the same content.

Relies on: [releases.md, Published assets](../../../specs/standalone-distribution/releases.md#published-assets)

## Files to Change
- `bin/release_standalone_assets.sh` — new
- `bin/test/release_standalone_assets.bats` — new
