# Update image pins

Resolve the official `darthjee/tent:2.0.0` and `darthjee/tent-test:2.0.0` image references, then replace all repository-owned 1.5.0 pins.

## Files to Change

- `docker-compose.yml` — update runtime and test image pins.
- `.circleci/config.yml` — update proxy test, lint, and release job image pins.
- `images` — update the standalone Tent tag and exact multi-arch digest.
- `bin/test/platform_image.bats` — update expected Tent references if fixtures are intentionally pinned to 1.5.0.
- `docs/agents/specs/standalone-distribution/images.md` — update the documented Tent pin.
- `docs/agents/architecture/infra.md` — update image/job documentation only where the current version text is stale.
