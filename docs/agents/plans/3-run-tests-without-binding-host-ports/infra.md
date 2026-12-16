# Infra Plan: Run tests without binding host ports

Main plan: [plan.md](plan.md)

## Overview

Split the port mappings into their own Compose file, cut the link between the test container and the dev database, give the MySQL host port its own variable, and update the Makefile and docs to match.

## Context

- `vega_tests` reaches `vega_mysql`, which publishes a host port, through its own `links` entry and through `base_build`, which inherits the link from the `base` anchor. Both must go.
- Compose auto-loads `docker-compose.override.yml`, so the new file must not use that name.
- A service whose resolved configuration changes is recreated when a command starts it as a dependency. A development command that uses the base file only would therefore recreate a running `vega_mysql` without its port. Every command that starts `vega_mysql` must load both files.
- The resulting configuration was checked in a scratch copy with Compose 2.40.0: the base file publishes nothing, the two files together publish the expected ports on `127.0.0.1`, and `vega_tests` depends only on `base_build` and `vega_mysql_test`.

## Steps

- [01 — Split the Compose files](infra/01-split-compose-files.md)
- [02 — Update the Makefile](infra/02-update-makefile.md)
- [03 — Update the documentation](infra/03-update-documentation.md)
- [04 — Verify](infra/04-verify.md)

## CI Checks

No CircleCI job runs these Compose files, so the pipeline does not cover this change. Step 04 is the check.

## Notes

- Documentation and agent files are included in this plan because they are small edits describing the same change. There is no `backend/`, `frontend/`, `proxy/` or `navi/` work.
- `docker-compose config` resolves every service, so it fails when `.env` or `.env.prod` is missing. Running a single service does not need the other file.
- `vega_app` and `vega_prod_app` both map host port 3030, as today. They are not meant to run together.
- Fixed `container_name` values are out of scope, so two Vega checkouts still clash.
