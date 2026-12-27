# Spec, docs and manual run

- Update `client.md` with the additions: recreation on a `FRONTEND_BASE_URL` change, the refusal
  of a `vega.env` lacking a secret, `~/.vega` mode on every `up`, the minimum `vault` version
  (error table and installer) and the stamp lines read by #32.
- Add the client and installer to the `standalone/` row of `docs/agents/folder-structure.md`.
- Manual run, once #30 is merged: build with `make standalone-smoke`, tag
  `darthjee/dev_vega-standalone:<v>-offline` as `darthjee/vega-standalone:<v>-offline`, then run
  `up --offline`, `status`, `down`, `up --offline`. It runs on the host and needs `vault` 0.4.0:
  ask the user before running or upgrading anything there. Report the result in the pull request.

Relies on: [specs.md](../../../specs/standalone-distribution/specs.md)

## Files to Change
- `docs/agents/specs/standalone-distribution/client.md` — additions above
- `docs/agents/folder-structure.md` — `standalone/` row
