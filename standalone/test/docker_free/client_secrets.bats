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

@test "a second up leaves the content of vega.env untouched and sets mode 600" {
  write_env "VEGA_LOG_LEVEL=debug"
  chmod 640 "$HOME/.vega/vega.env"
  cp "$HOME/.vega/vega.env" "$BATS_TEST_TMPDIR/before"

  run "$VEGA" up

  [ "$status" -eq 0 ]
  cmp "$HOME/.vega/vega.env" "$BATS_TEST_TMPDIR/before"
  [ "$(file_mode "$HOME/.vega/vega.env")" = "-rw-------" ]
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

@test "a key that is not a plain name is refused, naming only its line" {
  # Line 4 of each file. The first ones start with a no-break space, an em space
  # and an ideographic space, which Docker trims.
  for line in $'\xc2\xa0VEGA_IMAGE=private-value' $'\xe2\x80\x83COMPOSE_FILE=private-value' \
    $'\xe3\x80\x80MYSQL_IMAGE=private-value' $'\xc2\xa0private-value' $'\xef\xbb\xbfTENT_IMAGE=private-value' \
    "VEGA_IMAGE =private-value" "export KEY=private-value" "1KEY=private-value" "=private-value" \
    "private-value.key=1" $'K\xc3\x89Y=private-value'; do
    for locale in C C.UTF-8 en_US.UTF-8; do
      write_env "$line"

      LC_ALL="$locale" run --separate-stderr "$VEGA" up

      echo "$locale $line: $stderr"
      assert_refused "invalid variable name on line(s): 4"
      [[ "$output$stderr" != *private-value* ]]
      [[ "$output$stderr" != *IMAGE* ]]
      [[ "$output$stderr" != *user-* ]]
      refute_calls openssl
    done
  done
}

@test "plain names, blank lines, comments and leading ASCII blanks are accepted" {
  write_env "" $' \t ' $'  # caf\xc3\xa9 = comment' $'\tVEGA_LOG_LEVEL=caf\xc3\xa9' "_a1=" "HOME" $'MAIL=x\r'

  run "$VEGA" up

  [ "$status" -eq 0 ]
}

# An openssl which also writes vega.env, as a concurrent first `up` would
# between the check and the write.
concurrent_openssl() {
  cat >"$STUB_BIN_DIR/openssl" <<'STUB'
#!/usr/bin/env bash
printf '%s\n' VEGA_SECRET_KEY=other-secret VEGA_MYSQL_PASSWORD=other-password \
  VEGA_MYSQL_ROOT_PASSWORD=other-root FRONTEND_BASE_URL=https://other.example >"$HOME/.vega/vega.env"
printf 'mine\n'
STUB
}

# A filesystem without hard links.
without_hard_links() {
  printf '%s\n' '#!/usr/bin/env bash' 'exit 1' >"$STUB_BIN_DIR/ln"
  chmod +x "$STUB_BIN_DIR/ln"
}

assert_other_run_kept() {
  [ "$status" -eq 0 ]
  [ "$(head -n 1 "$HOME/.vega/vega.env")" = "VEGA_SECRET_KEY=other-secret" ]
  [[ "$output" != *"Secrets written"* ]]
  [[ "$(stub_calls vault)" == *VEGA_COOKIE_SECURE=true* ]]
  [ "$(ls -A "$HOME/.vega" | grep -c '^\.vega\.env')" -eq 0 ]
}

@test "secrets written meanwhile by another up are kept and read" {
  concurrent_openssl

  run "$VEGA" up

  assert_other_run_kept
}

@test "secrets written meanwhile are kept without hard links too" {
  concurrent_openssl
  without_hard_links

  run "$VEGA" up

  assert_other_run_kept
}

@test "the secrets are written on a filesystem without hard links" {
  without_hard_links

  run "$VEGA" up

  [ "$status" -eq 0 ]
  [ "$(file_mode "$HOME/.vega/vega.env")" = "-rw-------" ]
  [ "$(head -n 1 "$HOME/.vega/vega.env")" = "VEGA_SECRET_KEY=stub-secret-1" ]
  [ "$(ls -A "$HOME/.vega" | grep -c '^\.vega\.env')" -eq 0 ]
}

@test "without hard links, a held lock is refused and left in place" {
  without_hard_links
  mkdir -p "$HOME/.vega/.vega.env.lock"

  run --separate-stderr "$VEGA" up

  assert_refused ".vega.env.lock exists"
  [ ! -e "$HOME/.vega/vega.env" ]
  [ "$(ls -A "$HOME/.vega")" = ".vega.env.lock" ]
}

@test "a hangup while the secrets are written removes the temporary file" {
  REAL_CHMOD="$(command -v chmod)"
  export REAL_CHMOD
  cat >"$STUB_BIN_DIR/chmod" <<'STUB'
#!/usr/bin/env bash
case "$2" in
  */.vega.env.*) kill -HUP "$PPID" ;;
esac
exec "$REAL_CHMOD" "$@"
STUB
  "$REAL_CHMOD" +x "$STUB_BIN_DIR/chmod"

  run "$VEGA" up

  [ "$status" -eq 130 ]
  [ -z "$(ls -A "$HOME/.vega")" ]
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
