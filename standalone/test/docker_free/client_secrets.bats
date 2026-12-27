#!/usr/bin/env bats

# The `up` flags and preflight, and the secrets of vega.env.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
}

assert_refused() {
  [ "$status" -eq 1 ]
  [[ "$stderr" == *"vega: error: "*"$1"* ]]
  [[ "$stderr" == *"vega: hint: "* ]] || [ "${2:-}" = no-hint ]
}

assert_no_side_effect() {
  [ ! -e "$HOME/.vega" ]
  refute_calls openssl
}

@test "the first up writes the three secrets with mode 600 in a 700 directory" {
  run "$VEGA" up

  [ "$status" -eq 0 ]
  [ "$(file_mode "$HOME/.vega")" = "drwx------" ]
  [ "$(file_mode "$HOME/.vega/vega.env")" = "-rw-------" ]
  [ "$(cat "$HOME/.vega/vega.env")" = "VEGA_SECRET_KEY=stub-secret-1
VEGA_MYSQL_PASSWORD=stub-secret-2
VEGA_MYSQL_ROOT_PASSWORD=stub-secret-3" ]
  assert_calls openssl "--- call" rand -base64 32 "--- call" rand -hex 24 "--- call" rand -hex 24
  [ -z "$(ls "$HOME/.vega"/.vega.env.* 2>/dev/null)" ]
  [[ "$output" != *stub-secret* ]]
}

@test "a second up leaves vega.env untouched" {
  write_env "VEGA_LOG_LEVEL=debug"
  chmod 640 "$HOME/.vega/vega.env"
  cp "$HOME/.vega/vega.env" "$BATS_TEST_TMPDIR/before"

  run "$VEGA" up

  [ "$status" -eq 0 ]
  cmp "$HOME/.vega/vega.env" "$BATS_TEST_TMPDIR/before"
  [ "$(file_mode "$HOME/.vega/vega.env")" = "-rw-r-----" ]
  refute_calls openssl
  [[ "$output" != *user-* ]]
}

@test "every up sets ~/.vega to mode 700" {
  write_env
  chmod 755 "$HOME/.vega"

  run "$VEGA" up

  [ "$status" -eq 0 ]
  [ "$(file_mode "$HOME/.vega")" = "drwx------" ]
}

@test "a volume without vega.env is refused" {
  export STUB_VOLUME=1

  run --separate-stderr "$VEGA" up

  assert_refused "vega.env is missing but the data volume vault-vega-data exists"
  [[ "$stderr" == *"docker volume rm vault-vega-data"* ]]
  assert_no_side_effect
}

@test "vega.env without the volume is reused" {
  write_env

  run "$VEGA" up

  [ "$status" -eq 0 ]
  refute_calls openssl
}

@test "a refused key is refused without printing its value" {
  for line in VEGA_COOKIE_SECURE=private-value VEGA_IMAGE=private-value TENT_IMAGE=private-value \
    MYSQL_IMAGE=private-value COMPOSE_FILE=private-value "  COMPOSE_PROFILES=private-value" \
    VEGA_COOKIE_SECURE MYSQL_IMAGE $'VEGA_IMAGE\r'; do
    write_env "$line"

    run --separate-stderr "$VEGA" up

    echo "$line: $stderr"
    assert_refused "which vega does not allow"
    [[ "$stderr" != *private-value* ]]
    [[ "$output$stderr" != *user-* ]]
  done
}

@test "a refused key on a first line with a byte order mark is refused" {
  mkdir -p "$HOME/.vega"
  printf '\357\273\277VEGA_IMAGE=other\n' >"$HOME/.vega/vega.env"

  run --separate-stderr "$VEGA" up

  assert_refused "sets VEGA_IMAGE"
}

@test "a commented refused key is accepted" {
  write_env "# VEGA_IMAGE=other"

  run "$VEGA" up

  [ "$status" -eq 0 ]
}

@test "vega.env lacking a secret is refused, naming the missing keys" {
  mkdir -p "$HOME/.vega"
  printf '%s\n' VEGA_SECRET_KEY=user-secret-key VEGA_MYSQL_PASSWORD= VEGA_MYSQL_ROOT_PASSWORD \
    >"$HOME/.vega/vega.env"

  run --separate-stderr "$VEGA" up

  assert_refused "lacks VEGA_MYSQL_PASSWORD VEGA_MYSQL_ROOT_PASSWORD"
  [[ "$stderr" != *user-secret-key* ]]
  refute_calls openssl
}

@test "a missing openssl is refused on the first run, writing nothing" {
  without_commands openssl

  run --separate-stderr "$VEGA" up

  assert_refused "openssl not found"
  assert_no_side_effect
}

@test "a missing openssl does not matter once vega.env exists" {
  write_env
  without_commands openssl

  run "$VEGA" up

  [ "$status" -eq 0 ]
}

@test "a failing openssl leaves no vega.env" {
  export STUB_OPENSSL_FAIL_AT=2

  run --separate-stderr "$VEGA" up

  assert_refused "could not generate the secrets" no-hint
  [ ! -e "$HOME/.vega/vega.env" ]
  [ -z "$(ls -A "$HOME/.vega")" ]
}

@test "an old vault is refused before any side effect" {
  for version in 0.3.0 0.0.1; do
    export STUB_VAULT_OUTPUT_version="vault $version"

    run --separate-stderr "$VEGA" up

    assert_refused "vault $version is too old"
    [[ "$stderr" == *"darthjee/vault/releases/latest/download/install.sh"* ]]
    assert_no_side_effect
  done
}

@test "an unreadable vault version is refused" {
  export STUB_VAULT_OUTPUT_version="something else"

  run --separate-stderr "$VEGA" up

  assert_refused "could not read the version of vault"
  assert_no_side_effect
}

@test "a newer vault is accepted" {
  export STUB_VAULT_OUTPUT_version="vault 0.10.0"

  run "$VEGA" up

  [ "$status" -eq 0 ]
}

@test "docker and vault are refused on up before any side effect" {
  export STUB_DOCKER_INFO_STATUS=1

  run --separate-stderr "$VEGA" up
  assert_refused "cannot reach the Docker daemon"
  assert_no_side_effect

  unset STUB_DOCKER_INFO_STATUS
  without_commands vault

  run --separate-stderr "$VEGA" up
  assert_refused "vault not found"
  assert_no_side_effect
}

@test "a bad config fails up before anything is touched" {
  write_config "port=nope"

  run --separate-stderr "$VEGA" up

  [ "$status" -eq 1 ]
  refute_calls docker
  refute_calls vault
  [ ! -e "$HOME/.vega/vega.env" ]
}

@test "bad up flags are usage errors" {
  for flags in "--nope" "-p" "-p 0" "-p abc" "--bind" "--bind localhost"; do
    run --separate-stderr "$VEGA" up $flags

    echo "$flags: $stderr"
    [ "$status" -eq 2 ]
  done
  refute_calls docker
  refute_calls vault
  [ ! -e "$HOME/.vega" ]
}
