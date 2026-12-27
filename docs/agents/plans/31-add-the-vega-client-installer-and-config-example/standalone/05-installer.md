# Installer

Create `standalone/install.sh` (bash 3.2, sources nothing, `main "$@"` on the last line):

- read the `VEGA_VERSION` override, then the stamp line `VEGA_VERSION="x.y.z"`;
  `VEGA_INSTALL_DIR` defaults to `~/.local/bin`;
- check the OS (Linux or Darwin), Docker and that the folder is writable;
- download the `vega` asset of that release to a temporary folder over HTTPS, then one `mv -f`;
- when `vault` is missing, download the installer of `VAULT_VERSION="0.4.0"` to a file and run
  it; when an older `vault` is on `PATH`, warn with the upgrade command;
- warn when the folder is not on `PATH`; never use `sudo`, never touch `~/.vega` or volumes.

Relies on: [client.md](../../../specs/standalone-distribution/client.md#installer),
[images.md](../../../specs/standalone-distribution/images.md#digest-pins)

## Files to Change
- `standalone/install.sh` — new
- `standalone/test/docker_free/install.bats` — versions, overrides, missing Docker, existing and
  old `vault`, failed download
- `standalone/test/docker_free/versions.bats` — client and installer `VEGA_VERSION` are equal;
  `VAULT_VERSION` matches the `vault` entry of `images`
