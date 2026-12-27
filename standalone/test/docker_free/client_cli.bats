#!/usr/bin/env bats

# Help, version, usage errors and how `vault` is called.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
}

assert_usage_error() {
  [ "$status" -eq 2 ]
  [ -z "$output" ]
  [[ "$stderr" == *"vega: error: $1"* ]]
  [[ "$stderr" == *"vega help"* ]]
  refute_calls vault
  refute_calls docker
}

@test "help prints the usage on standard output" {
  run --separate-stderr "$VEGA" help

  [ "$status" -eq 0 ]
  [[ "$output" == *"Usage: vega <command>"* ]]
  [ -z "$stderr" ]
}

@test "version prints the client version" {
  version=$(client_version)
  [ -n "$version" ]

  run --separate-stderr "$VEGA" version

  [ "$status" -eq 0 ]
  [ "$output" = "vega $version" ]
}

@test "a missing command is a usage error" {
  run --separate-stderr "$VEGA"

  assert_usage_error "missing command"
}

@test "an unknown command is a usage error" {
  run --separate-stderr "$VEGA" nope

  assert_usage_error "unknown command: nope"
}

@test "an unknown option of help and version is a usage error" {
  run --separate-stderr "$VEGA" help --nope
  assert_usage_error "unknown option for 'help': --nope"

  run --separate-stderr "$VEGA" version --nope
  assert_usage_error "unknown option for 'version': --nope"
}

@test "vault runs from ~/.vega with the instance name" {
  mkdir -p "$HOME/.vega"

  run bash -c '. "$1" && vault_cmd logs -f' _ "$VEGA"

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" logs --name vega -f
  [ "$(cat "$STUB_LOG_DIR/vault.cwd")" = "$(cd "$HOME/.vega" && pwd -P)" ]
}

@test "the stamp lines are present in the exact form the release reads" {
  grep -qE '^VEGA_VERSION="[0-9]+\.[0-9]+\.[0-9]+"$' "$VEGA"
  grep -qx 'VEGA_IMAGE_DIGEST=""' "$VEGA"
  grep -qx 'VEGA_IMAGE_DIGEST_OFFLINE=""' "$VEGA"
}
