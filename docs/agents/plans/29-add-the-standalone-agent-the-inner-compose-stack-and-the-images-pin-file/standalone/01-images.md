# Pin the images
Create the root `images` file. Tags: `darthjee/vault:0.4.0`, `mysql:8.4.11`,
`darthjee/tent:1.5.0`, `bash:3.2`, and a current exact version tag of `tonistiigi/binfmt`,
`moby/buildkit`, `bats/bats` and `docker:<v>-cli` (never `latest`). Take each digest from
`docker buildx imagetools inspect <repo>:<tag>`: the **index** digest, and check it lists both
`linux/amd64` and `linux/arm64`. Never write a digest by hand or from memory.
Relies on: [Digest pins](../../../specs/standalone-distribution/images.md#digest-pins)

## Files to Change
- `images` — new pin file
