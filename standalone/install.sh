#!/usr/bin/env bash
# Installer of the `vega` client of the standalone distribution.
#
# Usage:
#   curl -fsSL https://github.com/darthjee/vega/releases/latest/download/install.sh | bash
#
# Variables:
#   VEGA_VERSION      client version to install (default: the version of this
#                     installer)
#   VEGA_INSTALL_DIR  where `vega` goes (default: ~/.local/bin)
#
# It checks the OS and Docker, downloads the `vega` asset of that release and
# installs the pinned `vault` CLI when `vault` is not on PATH. It never uses
# sudo and never touches ~/.vega or Docker volumes. Rerunning it upgrades the
# client.
#
# To verify it first, download install.sh and SHA256SUMS from one release and
# check them before running it.
#
# Compatible with bash 3.2, sources nothing, and all work runs from main,
# called on the last line, so a truncated download runs nothing.
set -euo pipefail

# The override is read before the stamp line, which the release rewrites.
requested_version="${VEGA_VERSION:-}"
VEGA_VERSION="0.4.0"
version="${requested_version:-$VEGA_VERSION}"

# The same version as the `vault` entry of the root `images` file.
VAULT_VERSION="0.4.0"

install_dir="${VEGA_INSTALL_DIR:-${HOME}/.local/bin}"
client_url="https://github.com/darthjee/vega/releases/download/$version/vega"
vault_installer_url="https://raw.githubusercontent.com/darthjee/vault/$VAULT_VERSION/install.sh"
vault_upgrade_command="curl -fsSL https://github.com/darthjee/vault/releases/latest/download/install.sh | bash"
staging=""

error() {
  printf 'vega-install: error: %s\n' "$*" >&2
}

warn() {
  printf 'vega-install: warning: %s\n' "$*" >&2
}

hint() {
  printf 'vega-install: hint: %s\n' "$*" >&2
}

info() {
  printf 'vega-install: %s\n' "$*"
}

is_version() {
  local pattern='^[0-9]+\.[0-9]+\.[0-9]+$'
  [[ "$1" =~ $pattern ]]
}

check_version() {
  if ! is_version "$version"; then
    error "invalid VEGA_VERSION '$version' (expected x.y.z)"
    exit 1
  fi
}

check_os() {
  local os
  os="$(uname -s)"
  case "$os" in
    Linux | Darwin) ;;
    *)
      error "unsupported OS: $os"
      hint "vega runs on Linux and macOS"
      exit 1
      ;;
  esac
}

check_tools() {
  if ! command -v docker >/dev/null 2>&1; then
    error "docker not found in PATH"
    hint "install Docker 28 or later (https://docs.docker.com/get-docker/) and run this installer again"
    exit 1
  fi
  if ! docker info >/dev/null 2>&1; then
    error "cannot reach the Docker daemon"
    hint "start Docker, check that your user may access it and run this installer again"
    exit 1
  fi
  if ! command -v curl >/dev/null 2>&1; then
    error "curl not found in PATH"
    hint "install curl and run this installer again"
    exit 1
  fi
}

check_dir() {
  if ! mkdir -p "$install_dir" 2>/dev/null || [ ! -w "$install_dir" ]; then
    error "$install_dir is not writable"
    hint "set VEGA_INSTALL_DIR to a writable folder"
    exit 1
  fi
}

# Removes the two files this installer downloads, then the empty folder.
cleanup() {
  [ -n "$staging" ] || return 0
  rm -f "$staging/vega" "$staging/vault-install.sh"
  rmdir "$staging" 2>/dev/null || true
}

# download <url> <file> - over HTTPS only, to a file, never into a shell.
download() {
  curl -fsSL --proto '=https' --proto-redir '=https' -o "$2" "$1"
}

fetch_client() {
  info "downloading vega $version"
  if ! download "$client_url" "$staging/vega"; then
    error "failed to download vega $version from $client_url"
    exit 1
  fi
  chmod 755 "$staging/vega"
}

# version_lower <a> <b> - whether x.y.z <a> is numerically lower than <b>.
version_lower() {
  local a1 a2 a3 b1 b2 b3
  IFS=. read -r a1 a2 a3 <<VERSION
$1
VERSION
  IFS=. read -r b1 b2 b3 <<VERSION
$2
VERSION
  [ "$((10#$a1))" -eq "$((10#$b1))" ] || { [ "$((10#$a1))" -lt "$((10#$b1))" ]; return; }
  [ "$((10#$a2))" -eq "$((10#$b2))" ] || { [ "$((10#$a2))" -lt "$((10#$b2))" ]; return; }
  [ "$((10#$a3))" -lt "$((10#$b3))" ]
}

# An existing vault is never replaced; an old one gets a warning.
check_installed_vault() {
  local output found
  output="$(cd / && vault version 2>/dev/null)" || output=""
  found="${output#vault }"

  if ! is_version "$found"; then
    warn "could not read the version of vault; vega needs $VAULT_VERSION or newer"
  elif version_lower "$found" "$VAULT_VERSION"; then
    warn "vault $found is too old; vega needs $VAULT_VERSION or newer"
  else
    return 0
  fi
  hint "upgrade it: $vault_upgrade_command"
}

ensure_vault() {
  if command -v vault >/dev/null 2>&1; then
    check_installed_vault
    return 0
  fi

  info "vault not found in PATH, installing vault $VAULT_VERSION"
  if ! download "$vault_installer_url" "$staging/vault-install.sh"; then
    error "failed to download the Vault installer from $vault_installer_url"
    exit 1
  fi
  if ! VAULT_VERSION="$VAULT_VERSION" bash "$staging/vault-install.sh"; then
    error "the Vault installer failed"
    exit 1
  fi
}

# The only write of the client to the install folder.
move_client() {
  mv -f "$staging/vega" "$install_dir/vega"
}

check_path() {
  case ":$PATH:" in
    *":$install_dir:"*) ;;
    *)
      warn "$install_dir is not on your PATH"
      hint "add it to your shell profile: export PATH=\"$install_dir:\$PATH\""
      ;;
  esac
}

main() {
  check_version
  check_os
  check_tools
  check_dir
  trap cleanup EXIT
  # Inside the install folder, so that the final mv is an atomic rename.
  staging="$(mktemp -d "$install_dir/.vega-install.XXXXXX")"
  fetch_client
  ensure_vault
  move_client
  info "vega $version installed to $install_dir/vega"
  check_path
}

main "$@"
