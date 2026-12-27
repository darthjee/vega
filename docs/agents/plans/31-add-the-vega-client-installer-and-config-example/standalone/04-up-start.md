# up: compare and start

- Image reference: `darthjee/vega-standalone:<v>[-offline]`, plus `@<digest>` when set.
- With a running instance, compare image, port, bind, `VEGA_COOKIE_SECURE` and
  `FRONTEND_BASE_URL` read with `docker inspect`. Same image: equal references, or the running
  one has no digest and the tag matches. An unreadable value counts as different; a foreign
  image warns. No difference: print the URL and how to apply `vega.env` changes. Otherwise print
  the reason, `vault down`, then start.
- Write `data-version` (higher of marker and client version) before starting.
- `vault up --image <ref> --env-file <vega.env> -p <bind>:<port>:80 -e VEGA_COOKIE_SECURE=...`
  plus `-e FRONTEND_BASE_URL=...` only when `vega.env` does not set it,
  `--runtime`, `--stop-timeout`,
  `--log-driver json-file --log-opt max-size=10m --log-opt max-file=5`, and `-f` when asked.
- Show Vault's stderr live and keep a copy; on a busy port add the `-p` / `port=` hint. Keep
  Vault's exit status (Ctrl-C exits `130`).
- Print the URL, that the first start may take several minutes, and to check `vega status`. With
  `-f`, print it before `vault up`.

Relies on: [client.md](../../../specs/standalone-distribution/client.md#cookie-mode-and-base-url),
[inner-stack.md](../../../specs/standalone-distribution/inner-stack.md#logs)

## Files to Change
- `standalone/bin/vega` — comparison and start
- `standalone/test/docker_free/client_up.bats` — exact `vault` arguments, no-op, each recreate
  reason, port conflict, Vault errors
