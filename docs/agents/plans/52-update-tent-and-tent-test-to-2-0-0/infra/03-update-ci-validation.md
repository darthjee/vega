# Update release and CI validation

Confirm that every CI and release path references the upgraded images consistently and run the relevant local Docker/Compose checks before committing.

## Files to Change

- `.circleci/config.yml` — ensure proxy test, lint, deployment upload, and standalone/release jobs use 2.0.0 consistently.
- `bin/test/platform_image.bats` and other release fixtures — update version-specific expectations.
- `docs/agents/architecture/infra.md` — keep job/image references and setup instructions accurate.
