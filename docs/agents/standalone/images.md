# Standalone — Images

Part of the [standalone distribution](../standalone.md). The Dockerfile targets, build arguments
and local build scripts are described in
[Standalone images (infra)](../architecture/infra/standalone.md#standalone-images).

## Images and tags

| Image | Dockerfile and target | Tags |
|-------|-----------------------|------|
| `darthjee/vega` | `dockerfiles/production_vega/Dockerfile` | `<v>`, `latest` |
| `darthjee/vega-standalone` (online) | `dockerfiles/standalone/Dockerfile`, `standalone` | `<v>`, `latest` |
| `darthjee/vega-standalone` (offline) | same file, `standalone-offline` | `<v>-offline`, `latest-offline` |

All are multi-arch manifests (`linux/amd64`, `linux/arm64`). `<v>` is the git release tag, not a
`version` file entry. The client always runs an exact version; the `latest` tags are a
convenience.

A local build (`bin/build_standalone.sh`) names its standalone images
`darthjee/dev_vega-standalone:<v>` and `<v>-offline`, and its application image
`darthjee/vega:<v>`, the same name as the published one.

The online image pulls the inner images on first start. The offline image carries them as
tarballs (`/vault/images/{vega,mysql,tent}.tar`, one architecture each) and sets
`COMPOSE_UP_ARGS="--pull never"`, so it starts with no network.

## Digest pins

The root `images` file holds every external image as
`<key>=<repo>:<tag>@sha256:<multi-arch index digest>`, one per line:

| Key | Image | Use |
|-----|-------|-----|
| `vault` | `darthjee/vault:0.4.0` | base of the standalone image |
| `mysql` | `mysql:8.4.11` | inner |
| `tent` | `darthjee/tent:2.0.0` | inner |
| `binfmt`, `buildkit` | QEMU and BuildKit helpers | release (they run privileged) |
| `bats`, `bash` | test runners | client tests |
| `docker` | `docker:<v>-cli` | Docker CLI and Compose plugin of the standalone test image |

- The build takes its references from this file, as build arguments, so a pin has one home.
  `standalone/install.sh` repeats the Vault version; a test keeps them equal.
- A pin must be a multi-arch index with both architectures and carry a digest. A test enforces
  the digest format; the build scripts do not, and nothing checks the architectures up front (a
  missing one fails only when a tarball is saved).
- The inner `darthjee/vega` is not in the file: the release builds it and passes the digest it
  pushed. The online `/vault/.env` references `darthjee/vega:<v>@sha256:<digest>`, and the offline
  tarball is saved from that reference. A local build without a digest keeps the plain tag.
- Released clients run the standalone image by digest too (see
  [published assets](../architecture/infra/releases.md#published-assets)).
- Bumping a pin is a manual, reviewed edit.

## Offline behaviour

Loading a tarball loses the registry digest, so the offline `/vault/.env` uses plain tags. The
bytes are still pinned, because each tarball is saved from the pinned manifest of its
architecture. The host needs only `vault`, Docker and the offline image: with the image already
pulled or loaded, `vega up --offline` works without a network on amd64 and arm64.

## Required tests

See [testing](testing.md#images).

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.
