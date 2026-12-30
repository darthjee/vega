# Infra Plan: Update Tent and Tent-test to 2.0.0

Main plan: [plan.md](plan.md)

## Shared contracts

- Update every repository-owned runtime/test pin to 2.0.0.
- The exact standalone digest pin is a release input and must be resolved from the pulled 2.0.0 multi-arch manifest.
- Ignore Tent's generated `.configured` marker in the development configuration directory.

## Steps

- [01 — Update image pins](infra/01-update-image-pins.md)
- [02 — Ignore setup marker](infra/02-ignore-configured-marker.md)
- [03 — Update release and CI validation](infra/03-update-ci-validation.md)

## CI Checks

- `docker-compose run --rm proxy_tests`
- `docker-compose run --rm proxy_lint`
- `make standalone-tests`
- `make standalone-tests-bash32`
- CI jobs: `proxy_extension_tests`, `proxy_lint`, `standalone_tests`, `standalone_tests_bash32`

## Notes

- Verify the 2.0.0 tag and digest against Docker Hub before editing the standalone pin.
- The production setup-wizard check cannot be completed locally unless an explicit deployment environment is available.
