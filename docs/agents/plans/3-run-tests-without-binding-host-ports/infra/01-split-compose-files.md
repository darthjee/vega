# Split the Compose files

Make the base file free of host ports, and make the test container independent of the dev database.

In `docker-compose.yml`:

- Remove the `ports:` block from `vega_mysql`, `vega_app`, `vega_prod_app`, `vega_fe`, `vega_proxy`, `vega_navi` and `vega_phpmyadmin`.
- Add a short comment at the top: no `ports:` belong in this file; they live in `docker-compose.ports.yml`.
- Add `links: []` to `base_build`, to drop the link inherited from the `base` anchor. Comment why.
- In `vega_tests`, keep only `vega_mysql_test:mysql_test` under `links`, and update the comment that says the dev `mysql` link is repeated.

Create `docker-compose.ports.yml` with only port mappings and a header comment explaining that it is opt-in and how to load it:

```yaml
services:
  vega_mysql:
    ports:
      - "127.0.0.1:${VEGA_MYSQL_HOST_PORT:-3306}:3306"
  vega_app:
    ports:
      - "127.0.0.1:3030:8080"
  vega_prod_app:
    ports:
      - "127.0.0.1:3030:8080"
  vega_fe:
    ports:
      - "127.0.0.1:3010:8080"
  vega_proxy:
    ports:
      - "127.0.0.1:3000:80"
  vega_navi:
    ports:
      - "127.0.0.1:3100:3000"
  vega_phpmyadmin:
    ports:
      - "127.0.0.1:3050:80"
```

In `.env.dev.sample`, add `VEGA_MYSQL_HOST_PORT=3306` to the MySQL block, with a comment saying it is the host port used by `docker-compose.ports.yml`. Keep `VEGA_MYSQL_PORT`, which the backend reads to connect.

## Files to Change
- `docker-compose.yml` — remove all `ports:`, drop the two links to `vega_mysql`, update comments
- `docker-compose.ports.yml` — new file holding the port mappings
- `.env.dev.sample` — add `VEGA_MYSQL_HOST_PORT`
