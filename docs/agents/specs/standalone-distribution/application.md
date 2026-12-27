# Application changes

Part of the [standalone distribution spec](specs.md).

## Release image

`darthjee/vega:<v>` is the production backend image, built from the existing
`dockerfiles/production_vega/Dockerfile`. `<v>` is the git release tag.

- Its entrypoint already runs `yarn migration:run` and then `exec node dist/main.js`, with
  `set -e`: a failed migration stops the boot with a non-zero exit. No change.
- It listens on `PORT`, default `8080`, as user `node`.
- With `STAGE=production` the demo-user migrations are skipped.
- It is built for `linux/amd64` and `linux/arm64`. The base image publishes each architecture
  under its own tag, so the release passes `BASE_VERSION=<b>` for amd64 and `<b>-arm64` for
  arm64, where `<b>` is the `production_vega-base` line of the root `version` file, and merges
  both into one multi-arch tag (see [releases.md](releases.md)). Release builds never use
  `latest` as the base.

Publishing `darthjee/vega` is an exception to the rule that the leaf images (`vega`,
`production_vega` and the local `dev_vega`) are not published. The four `*-base` images are
published and keep their current handling.

Checked for this spec: the image builds from the current tree and, on an empty MySQL 8.4.11 with
`STAGE=production`, applies all 17 migrations, seeds no user, and answers `/health.json` and
`/ready.json`.

## Health endpoint

`GET /health.json` answers:

```json
{ "status": "ok", "app": "vega", "version": "1.2.3" }
```

- `app` is the literal `vega`.
- `version` is the `version` of `backend/package.json`, which `scripts/bump_version.sh` already
  writes. It is read once at boot and injected into the health code; the controller stays thin.
- It stays `@Public()`, never cached, and touches no dependency.
- A release fails when the git tag and `backend/package.json` disagree
  (see [releases.md](releases.md)), so the reported version is always the image tag.

## Cookie setting

`VEGA_COOKIE_SECURE` decides whether the `access_token` cookie carries `Secure`. It is the only
session cookie. `httpOnly` and `SameSite=Strict` never change.

| Value | `Secure` |
| --- | --- |
| unset, `true` or anything unrecognized | yes |
| `false` | never |
| `loopback` | no only when the browser-facing host is loopback and `X-Forwarded-Proto` has no `https` entry; otherwise yes |

- The browser-facing host is `X-Forwarded-Host`, or `Host` when that header is absent.
- Loopback means exactly `localhost`, an IPv4 literal in `127.0.0.0/8` or `[::1]`, ignoring the
  port and case. A missing, malformed or comma-separated value is not loopback.
- The decision is per request, in the auth module, with the setting injected through
  `ConfigService`. It applies to setting and to clearing the cookie.

## Forwarded host

Tent's `default_proxy` moves the client's `Host` to `X-Forwarded-Host` and sets `Host` to the
upstream (`app:8080`). The backend therefore never sees the browser's host in `Host`, and a
`loopback` rule reading `Host` would never match.

The rename matches `Host` case-sensitively and only overwrites the exact `X-Forwarded-Host` name,
so a hand-crafted request could leave a second value in another casing. A new extension
middleware runs in `prependMiddlewares` of the `.json` rule, before the rename. It:

1. removes every casing of a client `X-Forwarded-Host`;
2. collapses every casing of `Host` into one `Host`.

It is added to both `rules/backend.php` files, which stay identical apart from the host.
`X-Forwarded-Proto` is left as received: it can only add `Secure`, never remove it, and a user's
TLS proxy needs it.

`OriginGuard`'s fallback for requests without `Sec-Fetch-Site` compares the `Origin` host with
the browser-facing host (`X-Forwarded-Host`, or `Host` when that header is absent), so it matches
behind Tent. A user's proxy that rewrites `Host` still needs the trusted origin taken from
`FRONTEND_BASE_URL` (see [inner-stack.md](inner-stack.md#environment-allowlist)).

## Local development image

The `base` anchor of `docker-compose.yml`, today tagged `darthjee/vega`, is tagged
`darthjee/dev_vega`, so a local build can never shadow the published release image. The
`build` target of the `Makefile` tags `$(DOCKER_ID_USER)/dev_vega` (plain and
`:$(BASE_VERSION)`) instead of `$(DOCKER_ID_USER)/vega`; its bare local `vega` tag stays. The
`infra` agent file is updated with it. Developers rebuild once.

The docs that describe image publishing (the `Makefile` comment, `AGENTS.md`, the `infra` agent
file, `environment-variables.md`, `architecture/infra.md` and `folder-structure.md`) state the
same rule:

- the four `*-base` images (`vega-base`, `circleci_vega-base`, `production_vega-base`,
  `vite_vega-base`) are published;
- the leaf images `vega` and `production_vega`, and the local `dev_vega`, are not;
- the exception is `darthjee/vega`, the planned [release image](#release-image) (nothing
  publishes it yet).

## Alternatives considered

- **A separate release Dockerfile, with Render pulling the published image** (Kerghan's layout):
  rejected for now, because it changes the Render deploy.
- **Version through a build argument**: rejected, since `package.json` is already in the image and
  already bumped on every release.
- **Trusting `Host` with a proxy rule that preserves it**: rejected, because keeping the client's
  `Host` away from the backend is Tent's default and the safer one.
- **Deriving `Secure` from `X-Forwarded-Proto` alone**: rejected, because plain HTTP on a LAN
  would silently lose `Secure`.

## Required tests

- Health: unit and e2e specs for the three fields, the version matching `package.json`, and the
  never-cached headers.
- Cookie: specs for every row of the table; loopback forms (`localhost`, `127.x`, `[::1]`, with
  and without port, upper case); non-loopback forms (LAN address, domain, `127.0.0.1.evil.test`,
  comma list); `X-Forwarded-Proto: https`; `Host` fallback; clearing on logout. The existing login
  e2e spec still sees `Secure` with the variable unset.
- Proxy: PHPUnit specs for the middleware (every casing of both headers) and for the rule wiring
  in dev and prod.
- Image: the smoke test checks the health body and that no demo user exists.

## Reference

- [Kerghan release images](https://github.com/darthjee/kerghan/blob/main/docs/agents/architecture/infra/releases.md)
- [Kerghan `loopback-host.ts`](https://github.com/darthjee/kerghan/blob/main/backend/src/auth/loopback-host.ts)
- [Kerghan Tent behaviours](https://github.com/darthjee/kerghan/blob/main/docs/agents/architecture/security.md#tent-behaviours-the-security-model-relies-on)
- [Tent host header guide](https://github.com/darthjee/tent/blob/main/docs/guides/tent/host-header.md)
- [vega cookie response](https://github.com/darthjee/vega/blob/main/backend/src/auth/auth-response.ts)
