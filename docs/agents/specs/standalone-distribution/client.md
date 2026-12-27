# Client and installer

Part of the [standalone distribution spec](specs.md).

`standalone/bin/vega` is a bash client (3.2 compatible, Linux and macOS) wrapping the `vault`
CLI. The instance is always `vega`: container `vault-vega`, data volume `vault-vega-data`. It
runs `vault` from `~/.vega`, so a `.vaultrc` or `.vault.env` in the current directory is ignored.
It requires `vault` 0.4.0 or newer, the first with `--log-opt`.

## Commands

| Command | Behaviour |
| --- | --- |
| `vega up [--offline] [-p PORT] [--bind ADDRESS] [-f]` | Creates secrets on first run, starts the instance, prints the URL. Already running with the same image and settings: says so. Different image, port, bind, cookie mode or `FRONTEND_BASE_URL`: recreates it, keeping the volume. `-f` runs in the foreground. |
| `vega down` | Stops and removes the container, keeping the volume. A missing instance is not an error. |
| `vega logs [-f]` | The instance logs. |
| `vega status` | `vault status`, the inner services, and the version reported by `/health.json`. |
| `vega help`, `vega version` | Usage; client version. |

`up` does not wait for the application: it says the first start may take several minutes and to
check `vega status`.

## Files

| Path | Content |
| --- | --- |
| `~/.vega/vega.env` | Secrets and backend variables. Mode `600`. |
| `~/.vega/config` | Client settings. Optional. |
| `~/.vega/data-version` | Highest client version that started the current volume. |

`~/.vega` is created with mode `700`, and every `up` sets that mode again, since the user may
have created the directory to copy `config.example`.

## Secrets

On the first `up`, the client writes `VEGA_SECRET_KEY` (`openssl rand -base64 32`),
`VEGA_MYSQL_PASSWORD` and `VEGA_MYSQL_ROOT_PASSWORD` (`openssl rand -hex 24` each) to
`vega.env`, atomically and with mode `600`. The file is published without overwriting: by a hard
link, or, where the filesystem has none, by a rename under the lock directory
`~/.vega/.vega.env.lock`. When a concurrent `up` wrote it first, that file is read and used.

- The content of an existing `vega.env` is never rewritten, but every `up` sets its mode to
  `600`. Users add mail or other variables by hand.
- `vega.env` missing while the volume exists: `up` refuses, and says to restore the file or
  remove the volume (`docker volume rm vault-vega-data`, which deletes all data). The passwords
  were fixed when the volume was initialized.
- `vega.env` present without the volume: it is reused.
- An existing `vega.env` that lacks any of the three secrets: `up` refuses, naming the missing
  keys.
- Refused keys in `vega.env`: `VEGA_COOKIE_SECURE`, `VEGA_IMAGE`, `TENT_IMAGE`, `MYSQL_IMAGE`
  and `COMPOSE_*`.
- Apart from comments and blank lines, every key must match `^[A-Za-z_][A-Za-z0-9_]*$`, in any
  locale; only leading ASCII whitespace is ignored. `up` refuses other lines (Docker also trims
  non-ASCII spaces, which would hide a refused key), naming only their line numbers.

## Settings

`standalone/config.example`, copied by the user to `~/.vega/config`. One `key=value` per line,
`#` comments, parsed and never sourced. Precedence: flag, then file, then default.

| Key | Default | Meaning |
| --- | --- | --- |
| `port` | `3000` | Host port. |
| `bind` | `127.0.0.1` | Host IPv4 address. A non-loopback value prints a warning. |
| `variant` | `online` | `online` or `offline`. |
| `runtime` | `auto` | `auto`, `sysbox` or `privileged`, as in `vault`. |
| `stop-timeout` | `60` | Seconds for a graceful stop. |

An unknown key warns. A bad line or value fails before anything is touched. Leading zeros of a
port are dropped.

## Cookie mode and base URL

The client passes both on every `up`:

- `FRONTEND_BASE_URL`: the value in `vega.env` if set, else the advertised URL
  `http://<host>:<port>`, where `<host>` is `127.0.0.1` for a loopback or `0.0.0.0` bind and the
  bound address otherwise.
- `VEGA_COOKIE_SECURE`: `true` when the effective base URL is `https`, else `loopback` (see
  [application.md](application.md#cookie-setting)). The client never passes `false`.

With a non-loopback bind and no `https` URL, `up` explains that login from another machine needs
a TLS reverse proxy and an `https` `FRONTEND_BASE_URL`; without it, login fails there by design.

## Data version guard

The marker `~/.vega/data-version` is written before each start as the higher of its value and the
client version. When the volume exists and the client version is lower than the marker, or lower
than the image of the running instance, `up` refuses and says which client version to install.
It never stops the running instance first. A missing marker is accepted and written. When the
volume does not exist, the marker is ignored and replaced.

## Errors

Each check runs before any side effect and prints an error and a hint:

| Situation | Behaviour |
| --- | --- |
| `docker` missing or daemon unreachable | Refuse; how to install or start Docker. |
| `vault` missing | Refuse; how to run the installer. |
| `vault` older than 0.4.0 | `up` refuses; how to upgrade it. |
| `openssl` missing | Refuse on first run, writing nothing. |
| `curl` missing | `status` skips the health probe with a warning. |
| Port already in use | Vault's error is shown, plus a hint to use `-p` or `port=`. |
| Rootless Docker, or Sysbox requested and missing | Vault's error is shown. |

On Linux with a Docker Engine older than 28, `up` also warns that a port published on
`127.0.0.1` can be reached from the LAN (see [security.md](security.md#network-exposure)).

## Installer

```bash
curl -fsSL https://github.com/darthjee/vega/releases/latest/download/install.sh | bash
```

`standalone/install.sh` checks the OS and Docker, downloads the `vega` asset of its own version
into `~/.local/bin` (`VEGA_INSTALL_DIR`, `VEGA_VERSION` override), and installs the pinned
`vault` CLI when `vault` is not on `PATH`. An older `vault` already on `PATH` is kept, with a
warning and the upgrade command. It never uses `sudo` and never touches `~/.vega` or
Docker volumes. All work runs from a function called on the last line, so a truncated download
runs nothing. Downloads are staged in a temporary folder inside the install folder, so the
client is replaced by an atomic rename. Rerunning it upgrades the client; the next `up` upgrades the instance. To verify
first, download `install.sh` and `SHA256SUMS` from one release and check them.

## Stamp lines

The release reads and rewrites these lines as text. Each one starts at column 0, in exactly this
form:

| File | Line |
| --- | --- |
| `standalone/bin/vega` | `VEGA_VERSION="x.y.z"` |
| `standalone/bin/vega` | `VEGA_IMAGE_DIGEST=""` |
| `standalone/bin/vega` | `VEGA_IMAGE_DIGEST_OFFLINE=""` |
| `standalone/install.sh` | `VEGA_VERSION="x.y.z"` |

The digests stay empty in the repository. In `install.sh`, the `VEGA_VERSION` override is read
before the stamp line. The client runs `darthjee/vega-standalone:<v>[-offline]`, with `@<digest>`
appended when the matching digest is set.

## Alternatives considered

- **Users call `vault` directly**: rejected; secrets, pinning and the guard would be manual.
- **`VEGA_COOKIE_SECURE=false` on a loopback bind** (Kerghan): rejected. `loopback` keeps
  `Secure` when a TLS proxy on the same host forwards to the loopback port.
- **Comparing only with the running instance** (Kerghan): rejected, because after `down` an older
  client would start on newer data.
- **Backend refusing unknown migrations**: rejected, since it would break a rollback on Render.

## Required tests

Bats, in `standalone/test/`, with stubbed `docker`, `vault`, `curl` and `openssl`, on current
bash and bash 3.2:

- every command and the `vault` arguments it produces, including the port publication on
  `127.0.0.1` by default;
- first run (file modes, three secrets), second run (file untouched), env file missing with a
  volume, refused keys;
- config parsing and precedence; cookie mode and base URL for loopback, LAN, `0.0.0.0` and
  `https`;
- data version guard: lower, equal, higher, missing marker, missing volume;
- each row of the error table;
- installer: versions, overrides, missing Docker, existing `vault`, failed download.

## Reference

- [Kerghan client](https://github.com/darthjee/kerghan/blob/main/docs/agents/standalone/client.md)
  and [`standalone/bin/kerghan`](https://github.com/darthjee/kerghan/blob/main/standalone/bin/kerghan)
- [Kerghan installer](https://github.com/darthjee/kerghan/blob/main/standalone/install.sh)
- [Kerghan `config.example`](https://github.com/darthjee/kerghan/blob/main/standalone/config.example)
- [Vault CLI](https://github.com/darthjee/vault)
