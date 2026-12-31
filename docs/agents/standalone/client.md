# Standalone — Client and installer

Part of the [standalone distribution](../standalone.md). `standalone/bin/vega` is a bash client
(3.2 compatible, Linux and macOS) wrapping the `vault` CLI. The instance is always `vega`:
container `vault-vega`, data volume `vault-vega-data`. It runs `vault` from `~/.vega`, so a
`.vaultrc` or `.vault.env` in the current directory is ignored. It requires `vault` 0.4.0 or
newer, the first with `--log-opt`.

## Commands

| Command | Behaviour |
|---------|-----------|
| `vega up [--offline] [-p PORT] [--bind ADDRESS] [-f]` | Creates secrets on first run, starts the instance, prints the URL. `-f` runs in the foreground |
| `vega down` | Stops and removes the container, keeping the volume. A missing instance is not an error |
| `vega logs [-f]` | The instance logs |
| `vega status` | `vault status` and, when running, the inner services and the version from `/health.json` (which must report `"app":"vega"`) |
| `vega help`, `vega version` | Usage; client version |

`up` does not wait for the application: it says the first start may take several minutes and to
check `vega status`. Usage errors exit `2`; a failed `vault up` exits with Vault's status.

On an instance that already runs, `up` compares the image, port, bind, cookie mode and base URL:

- all equal: it says so (a running image without a digest but with the same tag counts as equal);
- any different, or a state it cannot read: it recreates the instance, keeping the volume. A
  foreign image is replaced with a warning;
- a stopped instance is just started.

Changes to `vega.env`, `runtime` or `stop-timeout` do not recreate it; `up` suggests `down` then
`up`.

## Files

| Path | Content |
|------|---------|
| `~/.vega/vega.env` | Secrets and backend variables. Mode `600` |
| `~/.vega/config` | Client settings. Optional |
| `~/.vega/data-version` | Highest client version that started the current volume |

`~/.vega` is created with mode `700` (by `down`, `logs` and `status` too), and every `up` sets that
mode again, since the user may have created the directory to copy `config.example`.

## Secrets

On the first `up`, the client writes `VEGA_SECRET_KEY` (`openssl rand -base64 32`),
`VEGA_MYSQL_PASSWORD` and `VEGA_MYSQL_ROOT_PASSWORD` (`openssl rand -hex 24` each) to `vega.env`,
atomically and with mode `600`. The file is published without overwriting: by a hard link or,
where the filesystem has none, by a rename under the lock directory `~/.vega/.vega.env.lock`.
When a concurrent `up` wrote it first, that file is read and used.

- The content of an existing `vega.env` is never rewritten, but every `up` sets its mode to
  `600`. Users add mail or other variables by hand.
- `vega.env` missing while the volume exists: `up` refuses, and says to restore the file or
  remove the volume (`docker volume rm vault-vega-data`, which deletes all data). The passwords
  were fixed when the volume was initialized.
- `vega.env` present without the volume: it is reused.
- An existing `vega.env` lacking any of the three secrets (no non-empty value on any line), or
  unreadable: `up` refuses.
- Refused keys, with or without `=`: `VEGA_COOKIE_SECURE`, `VEGA_IMAGE`, `TENT_IMAGE`,
  `MYSQL_IMAGE` and `COMPOSE_*`.
- Apart from comments and blank lines, every key must match `^[A-Za-z_][A-Za-z0-9_]*$`, in any
  locale; only leading ASCII whitespace is ignored (a BOM and trailing CR are stripped). `up`
  refuses other lines, naming only their line numbers, because Docker also trims non-ASCII
  spaces, which would hide a refused key.

## Settings

`standalone/config.example`, copied by the user to `~/.vega/config`. One `key=value` per line,
parsed and never sourced; `#` starts a comment anywhere in a line and an empty value means the
default. Precedence: flag, then file, then default.

| Key | Default | Meaning |
|-----|---------|---------|
| `port` | `3000` | Host port |
| `bind` | `127.0.0.1` | Host IPv4 address. A non-loopback value prints a warning |
| `variant` | `online` | `online` or `offline` |
| `runtime` | `auto` | `auto`, `sysbox` or `privileged`, as in `vault` |
| `stop-timeout` | `60` | Seconds for a graceful stop |

An unknown key warns. A bad line or value fails `up` and `down`, the two commands that read the
file, before anything is touched. Leading zeros of a port are dropped. `runtime` and
`stop-timeout` have no flag, and no flag turns `variant=offline` back to online.

## Cookie mode and base URL

The client passes both on every `up`:

- `FRONTEND_BASE_URL`: the value in `vega.env` if set, else the advertised URL
  `http://<host>:<port>`, where `<host>` is `127.0.0.1` for a loopback or `0.0.0.0` bind and the
  bound address otherwise.
- `VEGA_COOKIE_SECURE`: `true` when the effective base URL is `https`, else `loopback` (see
  [CSRF](../architecture/security/csrf.md#cookie-secure-and-the-host-rewrite)). The client never
  passes `false`.

With a non-loopback bind and no `https` URL, `up` explains that login from another machine needs
a TLS reverse proxy and an `https` `FRONTEND_BASE_URL`; without it, login fails there by design.

## Data version guard

The marker `~/.vega/data-version` is written before each start with the client version. When the
volume exists and the client version is lower than the marker, or lower than the image of the
running instance, `up` refuses and says which client version to install. It never stops the
running instance first. A missing marker is accepted and written; a malformed one is refused.
When the volume does not exist, the marker is ignored and replaced.

## Errors

These checks print an error and a hint before any side effect:

| Situation | Behaviour |
|-----------|-----------|
| `docker` missing or daemon unreachable | Refuse; how to install or start Docker |
| `vault` missing | Refuse; how to run the installer |
| `vault` older than 0.4.0 | `up` refuses; how to upgrade it (other commands do not check the version) |
| `openssl` missing | Refuse on first run, writing nothing |
| `curl` missing | `status` skips the health probe with a warning |

A port already in use, rootless Docker, or Sysbox requested and missing are reported by Vault
(for a busy port, with a hint to use `-p` or `port=`). These appear after the secrets and the
data version marker are written and, on a recreate, after the old instance is down.

On Linux with a Docker Engine older than 28, `up` also warns that a port published on
`127.0.0.1` can be reached from the LAN (see [network exposure](security.md#network-exposure)).

## Installer

```bash
curl -fsSL https://github.com/darthjee/vega/releases/latest/download/install.sh | bash
```

`standalone/install.sh`:

- checks the OS, Docker, `curl`, the version format and that the install folder is writable;
- downloads the `vega` asset of its own version, over HTTPS, into `~/.local/bin`
  (`VEGA_INSTALL_DIR` and `VEGA_VERSION` override), warning when that folder is not on `PATH`;
- installs the pinned `vault` CLI, through Vault's own installer at that tag, when `vault` is not
  on `PATH`. An older `vault` already there is kept, with a warning and the upgrade command;
- never uses `sudo` and never touches `~/.vega` or Docker volumes.

All work runs from a function called on the last line, so a truncated download runs nothing.
Downloads are staged in a temporary folder inside the install folder, so the client is replaced
by an atomic rename. Rerunning it upgrades the client; the next `up` upgrades the instance. The
installer verifies no checksum: to verify first, download `install.sh` and `SHA256SUMS` from one
release and check them.

## Stamp lines

The release reads and rewrites these lines as text. Each starts at column 0, in exactly this
form:

| File | Line |
|------|------|
| `standalone/bin/vega` | `VEGA_VERSION="x.y.z"` |
| `standalone/bin/vega` | `VEGA_IMAGE_DIGEST=""` |
| `standalone/bin/vega` | `VEGA_IMAGE_DIGEST_OFFLINE=""` |
| `standalone/install.sh` | `VEGA_VERSION="x.y.z"` |

The digests stay empty in the repository. In `install.sh`, the `VEGA_VERSION` override is read
before the stamp line. The client runs `darthjee/vega-standalone:<v>[-offline]`, with
`@<digest>` appended when the matching digest is set.

## Required tests

See [testing](testing.md#client-and-installer).

> Folded from spec `docs/agents/specs/standalone-distribution/specs.md` by #16.
