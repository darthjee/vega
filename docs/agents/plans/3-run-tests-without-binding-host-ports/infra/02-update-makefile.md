# Update the Makefile

Load the ports file for development commands only.

- Add a variable for the two-file command:

  ```make
  DEV_COMPOSE=docker-compose -f docker-compose.yml -f docker-compose.ports.yml
  ```

- Use `$(DEV_COMPOSE)` in `setup`, `dev` and `dev-up`.
- Leave `tests` on plain `docker-compose`, so it uses the base file only.
- Comment why `setup` and `dev` need both files: they start `vega_mysql`, and using the base file only would recreate a running one without its port.

Do not add new targets.

## Files to Change
- `Makefile` — add `DEV_COMPOSE` and use it in the development targets
