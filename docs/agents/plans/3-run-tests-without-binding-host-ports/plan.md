# Plan: Run tests without binding host ports

Issue: [3-run-tests-without-binding-host-ports.md](../../issues/3-run-tests-without-binding-host-ports.md)

## Overview

Move every published port out of `docker-compose.yml` into an opt-in `docker-compose.ports.yml`, and stop `vega_tests` from starting the dev database. Test commands use the base file only; development commands load both files.

See [infra.md](infra.md) for the full plan.
