# Recheck setup wizard behavior

Build or start the online and offline standalone variants and verify the first request serves Vega rather than a Tent setup page. Separate generated configuration markers from application startup failures.

## Files to Change

- `standalone/scripts/smoke_test.sh` — add or strengthen setup-wizard/application assertions if the current smoke test does not already prove it.
- `standalone/test/**` — add coverage only if first-run setup state is not already covered.
