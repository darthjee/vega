# Backend Plan: Update Pidgey Client to 0.4.0

Main plan: [plan.md](plan.md)

## Overview

Keep the Pidgey backend integration exact-pinned and compatible with the new client. Changes are limited to dependency metadata, Pidgey tests, and Pidgey module documentation.

## Steps

- [01 - Upgrade the dependency](backend/01-upgrade-dependency.md)
- [02 - Verify compatibility and tests](backend/02-verify-compatibility-and-tests.md)
- [03 - Validate deployment and documentation](backend/03-validate-deployment.md)

## CI Checks

- `backend/`: `docker-compose run --rm vega_tests yarn coverage` (CI: `backend_tests`)
- `backend/`: `docker-compose run --rm vega_tests yarn lint` (CI: `backend_checks`)

## Notes

- Run package tooling only inside `docker-compose` containers.
- Do not expose Pidgey tokens in diffs, logs, test fixtures, or plan files.
