# Standalone Plan: Update Tent and Tent-test to 2.0.0

Main plan: [plan.md](plan.md)

## Shared contracts

- `images` must be the digest-pinned source for the standalone Tent image.
- Online and offline standalone builds must boot the application, not the Tent setup wizard.
- Existing standalone CLI and Compose test conventions remain in place.

## Steps

- [01 — Update standalone pin](standalone/01-update-standalone-pin.md)
- [02 — Recheck setup wizard behavior](standalone/02-recheck-setup-wizard.md)
- [03 — Update standalone fixtures and tests](standalone/03-update-fixtures-and-tests.md)

## CI Checks

- `make standalone-tests`
- `make standalone-tests-bash32`
- CI: `standalone_tests`, `standalone_tests_bash32`

## Notes

- A 2.0.0 setup marker may affect first-run state; tests must distinguish generated local state from application delivery.
