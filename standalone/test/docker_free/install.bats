#!/usr/bin/env bats

# The installer, with stubbed docker, vault, curl and uname.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
  INSTALLER="$STANDALONE_DIR/install.sh"
  VERSION="$(client_version)"
  INSTALL_DIR="$HOME/.local/bin"
}

client_url() {
  printf 'https://github.com/darthjee/vega/releases/download/%s/vega' "$1"
}

assert_installed() {
  [ "$status" -eq 0 ]
  [ -x "$1/vega" ]
  [ "$(cat "$1/vega")" = "downloaded from $(client_url "$2")" ]
  [ "$(ls -A "$TMPDIR")" = "" ]
  [ -z "$(ls -A "$1" | grep '^\.vega-install')" ]
}

assert_nothing_installed() {
  [ "$status" -eq 1 ]
  [ ! -e "$INSTALL_DIR/vega" ]
  [ -z "$(ls -A "$INSTALL_DIR" 2>/dev/null)" ]
  [ "$(ls -A "$TMPDIR")" = "" ]
}

@test "installs the client of its own version into ~/.local/bin over HTTPS" {
  run bash "$INSTALLER"

  assert_installed "$INSTALL_DIR" "$VERSION"
  [[ "$(stub_calls curl)" == *"--proto"*"=https"*"$(client_url "$VERSION")"* ]]
  [ ! -e "$HOME/.vega" ]
  [ ! -e "$STUB_LOG_DIR/vault_installer" ]
}

@test "stages the download inside the install folder" {
  run bash "$INSTALLER"

  [ "$status" -eq 0 ]
  [[ "$(stub_calls curl)" == *"$INSTALL_DIR/.vega-install."*"/vega"* ]]
}

@test "runs when piped into bash" {
  run bash -c 'bash <"$1"' _ "$INSTALLER"

  assert_installed "$INSTALL_DIR" "$VERSION"
}

@test "a truncated download runs nothing" {
  sed '$d' "$INSTALLER" >"$BATS_TEST_TMPDIR/truncated.sh"

  run bash "$BATS_TEST_TMPDIR/truncated.sh"

  [ "$status" -eq 0 ]
  [ -z "$output" ]
  refute_calls curl
  refute_calls docker
  [ "$(tail -n 1 "$INSTALLER")" = 'main "$@"' ]
}

@test "VEGA_VERSION and VEGA_INSTALL_DIR override the defaults" {
  VEGA_VERSION=9.8.7 VEGA_INSTALL_DIR="$BATS_TEST_TMPDIR/elsewhere" run bash "$INSTALLER"

  assert_installed "$BATS_TEST_TMPDIR/elsewhere" 9.8.7
  [ ! -e "$INSTALL_DIR/vega" ]
}

@test "a rerun upgrades the client in place" {
  VEGA_VERSION=0.0.1 run bash "$INSTALLER"
  [ "$status" -eq 0 ]

  run bash "$INSTALLER"

  assert_installed "$INSTALL_DIR" "$VERSION"
}

@test "an invalid VEGA_VERSION is refused" {
  VEGA_VERSION="../other" run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"invalid VEGA_VERSION"* ]]
  refute_calls curl
}

@test "an unsupported OS is refused" {
  STUB_UNAME_S=MINGW64_NT run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"unsupported OS"* ]]
  refute_calls curl
}

@test "macOS is supported" {
  STUB_UNAME_S=Darwin run bash "$INSTALLER"

  assert_installed "$INSTALL_DIR" "$VERSION"
}

@test "a missing docker is refused" {
  without_commands docker

  run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"docker not found"* ]]
  refute_calls curl
}

@test "an unreachable docker daemon is refused" {
  STUB_DOCKER_INFO_STATUS=1 run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"cannot reach the Docker daemon"* ]]
  refute_calls curl
}

@test "a missing curl is refused" {
  without_commands curl

  run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"curl not found"* ]]
}

@test "an install folder that cannot be created is refused" {
  : >"$BATS_TEST_TMPDIR/a-file"

  VEGA_INSTALL_DIR="$BATS_TEST_TMPDIR/a-file/bin" run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"is not writable"* ]]
}

@test "an existing vault is kept" {
  run bash "$INSTALLER"

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" version
  [ ! -e "$STUB_LOG_DIR/vault_installer" ]
  [[ "$output" != *"too old"* ]]
}

@test "an old vault is kept, with a warning and the upgrade command" {
  STUB_VAULT_OUTPUT_version="vault 0.3.0" run bash "$INSTALLER"

  assert_installed "$INSTALL_DIR" "$VERSION"
  [[ "$output" == *"vault 0.3.0 is too old"* ]]
  [[ "$output" == *"darthjee/vault/releases/latest/download/install.sh"* ]]
  [ ! -e "$STUB_LOG_DIR/vault_installer" ]
}

@test "a missing vault is installed at the pinned version" {
  without_commands vault

  run bash "$INSTALLER"

  assert_installed "$INSTALL_DIR" "$VERSION"
  [ "$(cat "$STUB_LOG_DIR/vault_installer")" = "0.4.0" ]
  [[ "$(stub_calls curl)" == *"raw.githubusercontent.com/darthjee/vault/0.4.0/install.sh"* ]]
}

@test "a failed client download installs nothing" {
  STUB_CURL_FAIL_URL=/vega/releases/ run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"failed to download vega $VERSION"* ]]
}

@test "a failed Vault installer download installs nothing" {
  without_commands vault

  STUB_CURL_FAIL_URL=/vault/ run bash "$INSTALLER"

  assert_nothing_installed
  [[ "$output" == *"failed to download the Vault installer"* ]]
}

@test "warns when the install folder is not on PATH, and only then" {
  run bash "$INSTALLER"
  [[ "$output" == *"$INSTALL_DIR is not on your PATH"* ]]

  PATH="$PATH:$INSTALL_DIR" run bash "$INSTALLER"
  [[ "$output" != *"is not on your PATH"* ]]
}

@test "the installer never uses sudo" {
  run grep -E '^[^#]*(^|[^[:alnum:]_])sudo([^[:alnum:]_]|$)' "$INSTALLER"

  [ "$status" -eq 1 ]
}
