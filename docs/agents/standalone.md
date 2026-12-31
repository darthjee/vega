# Standalone distribution

vega and everything it needs (MySQL, Tent, frontend and backend) as one Docker image built on
[darthjee/vault](https://github.com/darthjee/vault), run by the `vega` client:

```bash
vega up      # then open http://127.0.0.1:3000
```

## Parts

- [Inner stack](standalone/inner-stack.md): compose services, proxy configuration, environment
  allowlist, volumes, logs, MySQL 8.4.
- [Images](standalone/images.md): online and offline images, digest pins, tags.
- [Client and installer](standalone/client.md): commands, secrets, settings, installer.
- [Security](standalone/security.md): privileged mode, port binding, secrets, supply chain.
- [Testing](standalone/testing.md): bats tests and smoke test.
- [Releases](architecture/infra/releases.md): the release image, CI jobs and published assets.

## Scope

The distribution provides:

- the release image `darthjee/vega`, the inner compose stack, and the online and offline
  `darthjee/vega-standalone` images;
- the `vega` client (`up`, `down`, `logs`, `status`, `help`, `version`), the installer,
  `config.example` and `SHA256SUMS`;
- the CI release jobs, the smoke test and the bats tests.

It does not provide `update`, `reset`, `configure` or `diagnose` commands, shell completion,
built-in HTTPS, phpMyAdmin, log collection, data migration between MySQL versions, automatic
login, a default or admin user, or a command to create one.

Having no default or admin user means users register through the UI, nobody is an admin, and
`VEGA_USER_APPROVAL_REQUIRED` is fixed to `false` (a pending user could never be approved).

## Ownership

| Files | Owner agent |
|-------|-------------|
| `standalone/` (compose stack, its Tent configuration, client, installer, `config.example`, smoke test, bats tests) and the root `images` pin file | `standalone` |
| `dockerfiles/standalone/`, `bin/release_*.sh` and their tests, `docker-compose.yml`, `Makefile`, `.circleci/config.yml` (release jobs included) | `infra` |
| `proxy/extension/` and `proxy/*_configuration/` | `proxy` |
| `backend/` (health response, cookie setting) | `backend` |

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.
