# Plan: Update Pidgey Client to 0.4.0

Issue: [51-update-pidgey-client-from-0-2-0-to-0-4-0.md](../issues/51-update-pidgey-client-from-0-2-0-to-0-4-0.md)

## Overview

Upgrade the backend Pidgey email client from 0.2.0 to 0.4.0, verify that existing Pidgey failure handling remains compatible with 0.3.0's ambiguous 5xx classification, and update tests and module documentation. A deployment check is included for the Pidgey environment variables and password-recovery delivery, but no application API or data-model change is required.

## Context

The backend has a Pidgey `EmailMethod` registered outside the Mail module. Its package integration is pinned exactly in `backend/package.json`, represented in `backend/yarn.lock`, and covered by Jest unit and smoke specs. Pidgey 0.3.0 changed 5xx handling: some 500 and other ambiguous 5xx answers now set `possiblySent: true` because delivery may already have occurred.

## Implementation Steps

The backend owner has three ordered implementation areas:

- [01 - Upgrade the dependency](backend/01-upgrade-dependency.md)
- [02 - Verify compatibility and tests](backend/02-verify-compatibility-and-tests.md)
- [03 - Validate deployment and documentation](backend/03-validate-deployment.md)

## CI Checks

- `backend/`: `docker-compose run --rm vega_tests yarn coverage` (CI: `backend_tests`)
- `backend/`: `docker-compose run --rm vega_tests yarn lint` (CI: `backend_checks`)
- Integration suite is unaffected: no migration or real-database behavior changes.

## Notes

- This issue introduces no new environment variables.
- Deployment configuration must be reviewed as a separate release check; missing Pidgey variables should not affect native/default setups.
- A `possiblySent: true` failure must remain a failure and must not trigger an automatic blind retry.
