# Standalone images

Part of the [standalone distribution spec](specs.md).

## Images and tags

| Image | Dockerfile and target | Tags |
| --- | --- | --- |
| `darthjee/vega` | `dockerfiles/production_vega/Dockerfile` | `<v>`, `latest` |
| `darthjee/vega-standalone` (online) | `dockerfiles/standalone/Dockerfile`, `standalone` | `<v>`, `latest` |
| `darthjee/vega-standalone` (offline) | same file, `standalone-offline` | `<v>-offline`, `latest-offline` |

All are multi-arch manifests (`linux/amd64`, `linux/arm64`). `<v>` is the git release tag, not a
`version` file entry. The client always runs an exact version; `latest` tags are a convenience.

## Build

1. A frontend stage (`darthjee/vite_vega-base`, on the build platform, since its output does not
   depend on the architecture) runs `yarn build`.
2. `standalone` is `FROM darthjee/vault`. It copies `standalone/vault/`, the production Tent
   rules, the extension runtime files and the frontend build into `/vault`, and writes
   `/vault/.env`. The online image pulls the inner images on first start.
3. `standalone-offline` is `FROM standalone`. It copies that architecture's image tarballs
   (`vega.tar`, `mysql.tar`, `tent.tar`) into `/vault/images/`, strips the digests from
   `/vault/.env` and sets `COMPOSE_UP_ARGS="--pull never"`, so it starts with no network.

A per-Dockerfile ignore file keeps env files, `.git`, `node_modules`, `docker_volumes` and local
build output out of the context.

## Digest pins

The root `images` file holds every external image as
`<key>=<repo>:<tag>@sha256:<multi-arch index digest>`, one per line:

| Key | Image | Use |
| --- | --- | --- |
| `vault` | `darthjee/vault:0.4.0` | base of the standalone image |
| `mysql` | `mysql:8.4.11` | inner |
| `tent` | `darthjee/tent:1.5.0` | inner |
| `binfmt`, `buildkit` | QEMU and BuildKit helpers | release (they run privileged) |
| `bats`, `bash` | test runners | client tests |
| `docker` | `docker:<v>-cli` | Docker CLI and Compose plugin, used only by the compose test |

- The build takes its references from this file (build arguments), so a pin has one home.
  `standalone/install.sh` repeats the Vault version; a test keeps them equal.
- A pin must be a multi-arch index with both architectures. A tag without a digest is refused.
- The inner `darthjee/vega` is not in the file: the same release builds it and passes the digest
  it pushed. The online `/vault/.env` references `darthjee/vega:<v>@sha256:<digest>`, and the
  offline tarball is saved from that same reference. A local build without a digest keeps the
  plain tag.
- Released clients run the standalone image by digest too (see
  [releases.md](releases.md#published-assets)).
- Bumping a pin is a manual, reviewed edit. A bump script is a later improvement.

## Offline behaviour

Loading a tarball loses the registry digest, so the offline `/vault/.env` uses plain tags. The
bytes are still pinned, because the release saves each tarball from the pinned manifest of its
architecture. `vault`, `docker` and the offline image are all the host needs: with the image
already pulled or loaded, `vega up --offline` works without a network on amd64 and arm64.

## Alternatives considered

- **Online image only**: rejected by #10.
- **One image with a runtime switch**: rejected; the online image would carry every tarball.
- **Tags without digests**: rejected, because a tag can be moved after the release.
- **Renaming the development MySQL to 8.4 to share the pin**: rejected; development stays on 9.3.

## Required tests

- Every `images` entry is a `<repo>:<tag>@sha256:<64 hex>` reference, and the Vault version
  matches `install.sh`.
- Smoke test, both variants: `/vault/.env` holds only the three image variables, matching
  `images` (full references online, plain tags offline); no env file or secret is in the image.
- Offline: boot on a Docker network with no external access.

## Reference

- [Kerghan images and versioning](https://github.com/darthjee/kerghan/blob/main/docs/agents/standalone/release-and-caveats.md)
- [Kerghan Dockerfile](https://github.com/darthjee/kerghan/blob/main/dockerfiles/kerghan_standalone/Dockerfile)
- [Kerghan `images` file](https://github.com/darthjee/kerghan/blob/main/images)
- [Vault](https://github.com/darthjee/vault)
