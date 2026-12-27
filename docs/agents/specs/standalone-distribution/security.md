# Security

Part of the [standalone distribution spec](specs.md).

## Privileged mode

Vault runs a Docker daemon inside a container, which needs elevated privileges.

- **Sysbox** is recommended: root in the container is not root on the host. `runtime=auto` uses
  it when installed.
- **`--privileged`** is the fallback and disables most isolation: a process escaping the
  container is effectively root on the host. `vault` warns. The docs say so plainly and show
  `runtime=sysbox` to forbid the fallback.
- Rootless Docker and most managed container platforms are not supported.
- The inner daemon has no TCP listener, the host Docker socket is never mounted, and no inner
  service gets the inner socket.

## Network exposure

- Only Tent publishes a port, on `127.0.0.1` by default.
- **Docker Engine older than 28 on Linux** lets hosts on the same LAN segment reach ports
  published on `127.0.0.1` ([moby#45610](https://github.com/moby/moby/issues/45610)). The docs
  require 28 or later, and `up` warns on an older Linux engine.
- Registration is open: anyone who reaches the port can create an account. With no admin and no
  approval, exposing the port means accepting that.
- Built-in HTTPS is out of scope. LAN or remote access needs a TLS reverse proxy supplied by the
  user, sending `X-Forwarded-Proto: https`, with an `https` `FRONTEND_BASE_URL`.
- Behind Docker's port forwarding the backend may see a bridge address as the client IP, so the
  per-IP rate limits can be shared by all clients.

## Cookie mode and `Host` trust

`loopback` drops `Secure` according to the host the client says it used, carried in
`X-Forwarded-Host` (see [application.md](application.md#forwarded-host)). This is safe because:

- a browser sets `Host` itself, and a web page cannot forge it;
- a client that forges it only changes the attributes of its own cookie;
- a DNS-rebinding page arrives with the attacker's host name, which is not loopback;
- the new middleware guarantees one value, and anything ambiguous counts as not loopback.

It is not a defence against a user's own reverse proxy that rewrites the host to a loopback name
without `X-Forwarded-Proto`; the `https` base URL, which makes the client pass `true`, covers that
setup.

Accepted risk: a cookie without `Secure` on a loopback host is not port-scoped, so another local
service on the same host name receives it. `httpOnly` and `SameSite=Strict` never change, and
`OriginGuard` reads the same browser-facing host as the cookie rule
(see [CSRF](../../architecture/security/csrf.md)).

## Secrets

- Generated on the user's machine with `openssl`, in `~/.vega/vega.env` (mode `600`, directory
  `700`), never rewritten and never printed.
- No secret is in any image, build argument, layer or release asset. Build contexts exclude env
  files.
- They reach the containers as environment variables, so anyone with access to the host's Docker
  daemon can read them with `docker inspect`. That access is already root-equivalent.
- The MySQL root password is generated too and never logged.
- Losing `vega.env` means losing access to the data; the docs say to back it up.

## Supply chain

- External images are pinned by multi-arch index digest in `images`; the inner application image
  and the released client's standalone reference are pinned by the release.
- Published version tags are never overwritten.
- `SHA256SUMS` detects a damaged or mismatched download, not a compromised GitHub release. Image
  signing and provenance are not done.
- The application base image is selected by its version tag, not by digest, as is the frontend
  build base. This is accepted: both are built by this repository's own pipeline.
- A pinned image does not receive upstream rebuilds: security fixes arrive with a new release
  after a deliberate bump.
- The `curl | bash` installer runs what the release serves; the docs offer the verify-first path.

## Information exposure

`/health.json` is public and now reports the application name and version. This helps an attacker
match known vulnerabilities, and is accepted: the default exposure is loopback only, the client
and smoke test need it, and the project is public. No dependency versions or error details are
exposed.

## Alternatives considered

- **Requiring Sysbox**: rejected; it is not available on Docker Desktop.
- **Publishing on `0.0.0.0` by default**: rejected by #10.
- **Hiding the version**: rejected; status and the release check depend on it.

## Required tests

- The default publication is on `127.0.0.1`, and a non-loopback bind warns.
- The old-engine warning appears on Linux below 28 only.
- File and directory modes; secrets never appear in client output.
- Smoke test: no env file or secret in the images or their history.
- The cookie and middleware tests of [application.md](application.md#required-tests).
- A security review of the implementation pull requests that touch cookies, proxy rules or the
  compose stack.

## Reference

- [Vault security guide](https://github.com/darthjee/vault)
- [Kerghan caveats](https://github.com/darthjee/kerghan/blob/main/docs/agents/standalone/release-and-caveats.md)
- [Kerghan security model](https://github.com/darthjee/kerghan/blob/main/docs/agents/architecture/security.md)
- [Sysbox](https://github.com/nestybox/sysbox)
- [moby#45610](https://github.com/moby/moby/issues/45610)
