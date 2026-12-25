# Issue: Generate standalone distribution design spec

**Spec hub:** [docs/agents/specs/standalone-distribution/specs.md](docs/agents/specs/standalone-distribution/specs.md)

## Description
#10 adds a Vault-based standalone distribution to vega: the whole stack in one Docker image, a client command to run it, images on Docker Hub and the client on GitHub releases. The main decisions (scope, image names, edge cases, testing, security) are settled in #10; this spec turns them into a design precise enough to implement from. Kerghan is the reference implementation:

- [Standalone distribution](https://github.com/darthjee/kerghan/blob/main/docs/agents/standalone.md) and its [parts](https://github.com/darthjee/kerghan/tree/main/docs/agents/standalone)
- [Standalone folder](https://github.com/darthjee/kerghan/tree/main/standalone)
- [Release jobs](https://github.com/darthjee/kerghan/blob/main/docs/agents/architecture/infra/releases.md)
- [Vault](https://github.com/darthjee/vault), also documented in `docs/agents/external/vault/`

This issue generates the spec for #10. The spec hub is the path in this issue's `**Spec hub:**` pointer.

## Problem
The decisions in #10 are not yet a design precise enough to implement from.

## Expected Behavior
- The hub exists at the pointer path and every part it lists exists.
- The hub has `Status: Ready`, an `Origin` line reading `#10`, a `## Fold map` and a `**Folded by:**` line naming the fold sub-issue.
- Every part ends with `## Reference` and `## Required tests` sections, as `docs/agents/specs.md` requires.
- `docs/agents/specs.md` has the row for the hub.

## Solution
### What to do

- Create the hub and its parts at the path in this issue's pointer, and list the parts under `## Parts` in the hub. Cover at least:
  - the release image (migrations on boot, health endpoint reporting name and version, the retagged local dev image);
  - the inner compose stack and proxy configuration, including environment allowlist and MySQL 8.4;
  - the online and offline standalone images and digest pins;
  - the client, installer, `config.example` and the `VEGA_COOKIE_SECURE` setting;
  - CI release jobs and published assets;
  - testing and security.
- Confirm that the existing migrations run on MySQL 8.4.
- Include the permanent docs from #10's scope in the fold map: a `standalone.md` page and the broken mentions in `docs/agents/external.md`.
- Start the hub's `## Fold map`: map every part or section to a destination under `docs/agents`, or to `drop`.
- Set the hub `Status` to `Drafting`, then straight to `Ready` once drafting is complete (no enhancement issue follows).
- Set the hub's `**Folded by:**` to `#16`, the fold sub-issue of #10.
- Add the row for the hub to `docs/agents/specs.md`.

This issue produces design documents only: no code.

### Spec layout

The hub is `specs.md`, with these parts:

| Part | Covers |
|---|---|
| `application.md` | Release image, health endpoint, `VEGA_COOKIE_SECURE`, local dev image retag |
| `inner-stack.md` | Compose services, proxy configuration, environment allowlist, volumes, logs |
| `images.md` | Online and offline standalone images, digest pins, tags |
| `client.md` | Client commands, secrets, installer, `config.example` |
| `releases.md` | CI jobs, their order, published assets and required CI variables |
| `security.md` | Threats, privileged mode, port binding, secrets |

### Scope boundaries

In scope: the design of everything in the first version listed in #10, and nothing listed there as
later.

Fold map destinations must be under `docs/agents/`, so the `standalone` agent file
(`.claude/agents/standalone.md`) cannot be one. The spec defines the agent's ownership, and an
implementation issue creates the file.

### Alternative solutions

The decisions in #10 are not reopened. Each part records, briefly, the alternatives considered for
the choices the spec itself makes. Kerghan is the starting point, but its later features (MySQL
data migration, phpMyAdmin, log collector, automatic login) are not copied.

### Edge cases to cover

- First run, restart with the volume kept, missing env file with an existing volume.
- A port already in use, and Docker or `vault` missing.
- An older image started against newer data.
- A failed migration on boot.
- Offline start with no network, on amd64 and arm64.
- A release run repeated for the same tag, and a release without Docker Hub credentials, which
  skips publishing without failing.

### Backward compatibility

The spec must show that the Render deploy, the existing tag pipeline and default `Secure` cookies
are unchanged.

### Testing strategy

Every part's `## Required tests` section names the tests its implementation must add. For this
issue itself, verification is the acceptance criteria.

The MySQL 8.4 check is done by running the existing backend integration suite against
`mysql:8.4.11` through `docker-compose`, with a temporary override that is not committed. The
result is recorded in `inner-stack.md`. If it fails, the spec records the failure and the fix it
requires, and does not switch versions silently.

### Performance and security

`security.md` must address: `--privileged` and Sysbox, loopback binding (including Docker Engine
older than 28 on Linux), the `loopback` cookie mode and how the `Host` header can be trusted behind
the proxy, secret generation and file modes, no secrets in images, digest pinning, and the version
exposed by the public health endpoint.

### Ownership

This issue is documentation only and belongs to `architect`. In the spec, the `standalone` agent
owns the new top-level `standalone/` folder and the root `images` pin file; CI release jobs belong
to `infra`.

### Dependencies

None: this is the first issue in the split of #10.
