# Standalone distribution

- **Status:** Ready
- **Origin:** #10
- **Folded by:** #16

## Goal

Ship vega and everything it needs (MySQL, Tent, frontend and backend) as one Docker image built on
[darthjee/vault](https://github.com/darthjee/vault), run by a client command:

```bash
vega up      # then open http://127.0.0.1:3000
```

## Scope

In the first version:

- the release image `darthjee/vega`, the inner compose stack, and the online and offline
  `darthjee/vega-standalone` images;
- the `vega` client (`up`, `down`, `logs`, `status`), installer, `config.example` and
  `SHA256SUMS`;
- CI release jobs, the smoke test and the bats tests;
- the permanent docs: a `standalone.md` page, a `standalone` agent and a fixed
  `external.md`.

Later, not designed here: `update`, `reset`, `configure`, `diagnose`, shell completion, built-in
HTTPS, phpMyAdmin, log collection, data migration between MySQL versions, automatic login, a
default or admin user and a command to create one.

Consequences of having no default or admin user: users register through the UI, nobody is an
admin, and `VEGA_USER_APPROVAL_REQUIRED` is fixed to `false` (a pending user could never be
approved).

## Ownership

| Files | Owner |
| --- | --- |
| `standalone/` (compose stack, its Tent configuration, client, installer, `config.example`, smoke test, bats tests) and the root `images` pin file | `standalone` |
| `dockerfiles/standalone/`, `bin/release_*.sh` and their tests, `docker-compose.yml`, `Makefile`, `.circleci/config.yml` (release jobs included) | `infra` |
| `proxy/extension/` and `proxy/*_configuration/` | `proxy` |
| `backend/` (health response, cookie setting) | `backend` |

The `standalone` agent does not exist yet: an implementation issue creates
`.claude/agents/standalone.md` with the ownership above and adds it to `AGENTS.md`.

## Backward compatibility

| Existing behaviour | Why it is unchanged |
| --- | --- |
| Render deploy | Render still builds `dockerfiles/production_vega/Dockerfile` from the deploy branch. The Dockerfile and entrypoint do not change. |
| Tag pipeline | New jobs are added beside the existing ones. No existing job requires a new job, so a failed standalone release never blocks a deploy. |
| `Secure` cookies | `VEGA_COOKIE_SECURE` defaults to `true`, and nothing outside standalone sets it. |
| Health probes | `GET /health.json` keeps `"status":"ok"` and only gains two fields. `GET /ready.json` is unchanged. |
| Production proxy | The one new middleware only removes a header the backend does not read today (see [application.md](application.md#forwarded-host)). |
| Local development | Developers rebuild once, because the local image is retagged `darthjee/dev_vega`. |

## Parts

- [application.md](application.md): release image, health endpoint, `VEGA_COOKIE_SECURE`, local
  dev image retag.
- [inner-stack.md](inner-stack.md): compose services, proxy configuration, environment allowlist,
  volumes, logs, MySQL 8.4 check.
- [images.md](images.md): online and offline standalone images, digest pins, tags.
- [client.md](client.md): client commands, secrets, installer, `config.example`.
- [releases.md](releases.md): CI jobs, their order, published assets and required CI variables.
- [security.md](security.md): threats, privileged mode, port binding, secrets.

## Fold map

| Part / section | Destination |
| --- | --- |
| hub: Goal, Scope, Ownership | `docs/agents/standalone.md` |
| hub: Backward compatibility | `drop` (describes the change, not the behaviour) |
| hub: Reference | `drop` (citations last only as long as the spec) |
| hub: Required tests | `docs/agents/standalone/testing.md` |
| `application.md` | `docs/agents/architecture/infra/releases.md` (release image) and `docs/agents/backend/routes/health.md` (health) and `docs/agents/environment-variables.md` (`VEGA_COOKIE_SECURE`) and `docs/agents/architecture/proxy.md` (forwarded host) and `docs/agents/architecture/security/csrf.md` (cookie `Secure`, `Host` rewrite) and `docs/agents/architecture/infra.md` (dev image tag) |
| `inner-stack.md` | `docs/agents/standalone/inner-stack.md` |
| `images.md` | `docs/agents/standalone/images.md` |
| `client.md` | `docs/agents/standalone/client.md` |
| `releases.md` | `docs/agents/architecture/infra/releases.md` and `docs/agents/environment-variables.md` (CI variables) and `docs/agents/architecture/infra.md` (job graph, published images) |
| `security.md` | `docs/agents/standalone/security.md` |

The fold also:

- rewrites the Vault entry of `docs/agents/external.md`, which today names another project, its
  image and a `standalone.md` link that does not resolve, so that it describes vega and links
  `standalone.md`;
- distributes the `## Required tests` sections to `docs/agents/standalone/testing.md`, and drops
  the `## Reference` and "Alternatives" sections.

## Required tests

Each part lists its own. Across parts:

- every acceptance run goes through `docker-compose` or `make`, never host tooling;
- the existing backend, frontend and proxy suites and linters keep passing;
- the smoke test ([releases.md](releases.md#smoke-test)) proves the parts work together.

## Reference

- [Issue #10](https://github.com/darthjee/vega/issues/10)
- [Kerghan standalone distribution](https://github.com/darthjee/kerghan/blob/main/docs/agents/standalone.md)
  and its [parts](https://github.com/darthjee/kerghan/tree/main/docs/agents/standalone)
- [Kerghan standalone folder](https://github.com/darthjee/kerghan/tree/main/standalone)
- [Kerghan release jobs](https://github.com/darthjee/kerghan/blob/main/docs/agents/architecture/infra/releases.md)
- [Vault](https://github.com/darthjee/vault)
