# Mark the release as latest

The script creates the release with `--latest=false`, so the assets job must mark it.

In `bin/release_standalone_assets.sh`:

- Compute `highest_tag` once, before any `gh` write, so a failed tag fetch uploads nothing.
- `ensure_release` always creates a missing release with `--latest=false`, keeping the `vega <tag>` notes; an existing release is still not recreated.
- After the upload succeeds, when the tag is the highest one, run `gh release edit "$CIRCLE_TAG" --repo "$GITHUB_REPOSITORY" --latest`. A failure there fails the job; rerunning it is safe.

A lower tag is never marked latest. Without the Docker Hub credentials the job still skips.

Tests: add `release edit` to `bin/test/stubs/gh` (with a status variable to fail it). Cover: edit after upload for the highest tag, including an existing release; no edit for a lower tag, a failed upload or a failed fetch; a failing edit fails the job. Update the creation tests, which now always expect `--latest=false`.

## Files to Change
- `bin/release_standalone_assets.sh` — mark the highest release latest after the upload.
- `bin/test/release_standalone_assets.bats` — new and updated cases.
- `bin/test/stubs/gh` — handle `release edit`.
