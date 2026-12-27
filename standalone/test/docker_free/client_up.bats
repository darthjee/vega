#!/usr/bin/env bats

# How `up` starts, keeps and recreates the instance.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
  write_env
  VERSION="$(client_version)"
  IMAGE="darthjee/vega-standalone:$VERSION"
}

# The logged `vault up` call with the default settings. The arguments are the
# image, the publication, the cookie mode and the base URL ('' when vega.env
# sets it).
up_call() {
  printf '%s\n' "--- call" up --name vega --image "$1" --env-file "$HOME/.vega/vega.env" \
    -p "$2" -e "VEGA_COOKIE_SECURE=$3"
  [ -z "$4" ] || printf '%s\n' -e "FRONTEND_BASE_URL=$4"
  printf '%s\n' --runtime auto --stop-timeout 60 \
    --log-driver json-file --log-opt max-size=10m --log-opt max-file=5
}

default_up_call() {
  up_call "$IMAGE" 127.0.0.1:3000:80 loopback http://127.0.0.1:3000
}

# A running instance matching the default settings.
running_instance() {
  export STUB_RUNNING=true STUB_IMAGE="$IMAGE" STUB_PORT=3000 STUB_BIND=127.0.0.1
  export STUB_ENV="PATH=/usr/bin
VEGA_SECRET_KEY=user-secret-key
VEGA_COOKIE_SECURE=loopback
FRONTEND_BASE_URL=http://127.0.0.1:3000"
}

vault_calls() {
  assert_calls vault "--- call" version "$@"
}

# A copy of the client stamped with image digests.
stamped_client() {
  sed -e 's/^VEGA_IMAGE_DIGEST=""$/VEGA_IMAGE_DIGEST="sha256:aaa"/' \
    -e 's/^VEGA_IMAGE_DIGEST_OFFLINE=""$/VEGA_IMAGE_DIGEST_OFFLINE="sha256:bbb"/' \
    "$VEGA" >"$BATS_TEST_TMPDIR/vega"
  chmod +x "$BATS_TEST_TMPDIR/vega"
  VEGA="$BATS_TEST_TMPDIR/vega"
}

assert_recreated() {
  [ "$status" -eq 0 ]
  [[ "$output" == *"Recreating the instance: $1"* ]]
  [[ "$output" != *user-secret-key* ]]
  calls="$(stub_calls vault | tr '\n' ' ')"
  [[ "$calls" == *"down --name vega --stop-timeout 60 --- call up --name vega"* ]]
  : >"$STUB_LOG_DIR/vault.log"
}

@test "up starts the instance on 127.0.0.1 with the log limits" {
  run "$VEGA" up

  [ "$status" -eq 0 ]
  vault_calls "$(default_up_call)"
  [[ "$output" == *"vega is starting at http://127.0.0.1:3000"* ]]
  [[ "$output" == *"several minutes"*"vega status"* ]]
  [ "$(cat "$HOME/.vega/data-version")" = "$VERSION" ]
  [ "$(tail -n 1 "$STUB_LOG_DIR/vault.cwd")" = "$(cd "$HOME/.vega" && pwd -P)" ]
  [ -z "$(ls -A "$TMPDIR")" ]
}

@test "no secret is printed or passed to vault" {
  export HOME="$BATS_TEST_TMPDIR/first_run"
  mkdir "$HOME"

  run "$VEGA" up

  [ "$status" -eq 0 ]
  [[ "$output" != *stub-secret* ]]
  [[ "$(stub_calls vault)" != *stub-secret* ]]
}

@test "up takes the settings from the flags and the config" {
  write_config "port=4000" "bind=0.0.0.0" "runtime=sysbox" "stop-timeout=5" "variant=offline"

  run "$VEGA" up -p 5000

  [ "$status" -eq 0 ]
  vault_calls "--- call" up --name vega --image "$IMAGE-offline" \
    --env-file "$HOME/.vega/vega.env" -p 0.0.0.0:5000:80 -e VEGA_COOKIE_SECURE=loopback \
    -e FRONTEND_BASE_URL=http://127.0.0.1:5000 --runtime sysbox --stop-timeout 5 \
    --log-driver json-file --log-opt max-size=10m --log-opt max-file=5
}

@test "a base URL set in vega.env is not passed again, and https gives Secure cookies" {
  write_env "FRONTEND_BASE_URL=https://vega.example.com"

  run "$VEGA" up

  [ "$status" -eq 0 ]
  vault_calls "$(up_call "$IMAGE" 127.0.0.1:3000:80 true '')"
  [[ "$output" == *"at https://vega.example.com"* ]]
}

@test "an empty last base URL in vega.env uses the advertised URL" {
  write_env "FRONTEND_BASE_URL=https://old.example.com" "FRONTEND_BASE_URL="

  run "$VEGA" up

  [ "$status" -eq 0 ]
  vault_calls "$(default_up_call)"
}

@test "a LAN bind publishes and advertises its address" {
  run "$VEGA" up --bind 192.168.1.10

  [ "$status" -eq 0 ]
  vault_calls "$(up_call "$IMAGE" 192.168.1.10:3000:80 loopback http://192.168.1.10:3000)"
}

@test "a stamped client runs each variant by digest" {
  stamped_client

  run "$VEGA" up
  [ "$status" -eq 0 ]
  vault_calls "$(up_call "$IMAGE@sha256:aaa" 127.0.0.1:3000:80 loopback http://127.0.0.1:3000)"

  : >"$STUB_LOG_DIR/vault.log"
  run "$VEGA" up --offline
  [ "$status" -eq 0 ]
  vault_calls "$(up_call "$IMAGE-offline@sha256:bbb" 127.0.0.1:3000:80 loopback http://127.0.0.1:3000)"
}

@test "-f runs in the foreground and prints the URL first" {
  export STUB_VAULT_OUTPUT_up="from-the-foreground"

  run "$VEGA" up -f

  [ "$status" -eq 0 ]
  vault_calls "$(default_up_call)" -f
  [[ "$output" == *"vega will be at http://127.0.0.1:3000"*from-the-foreground ]]
}

@test "a stopped instance is simply started" {
  running_instance
  export STUB_RUNNING=false

  run "$VEGA" up

  [ "$status" -eq 0 ]
  vault_calls "$(default_up_call)"
}

@test "a matching running instance is left alone" {
  running_instance

  run "$VEGA" up

  [ "$status" -eq 0 ]
  [[ "$output" == *"vega is already running at http://127.0.0.1:3000"* ]]
  [[ "$output" == *"'vega down' then 'vega up'"* ]]
  [[ "$output" != *user-secret-key* ]]
  vault_calls
  [ ! -e "$HOME/.vega/data-version" ]
}

@test "a running instance with no digest and the same tag is kept" {
  stamped_client
  running_instance

  run "$VEGA" up

  [ "$status" -eq 0 ]
  [[ "$output" == *"already running"* ]]
  vault_calls
}

@test "a different image recreates the instance" {
  running_instance

  STUB_IMAGE=darthjee/vega-standalone:0.0.1 run "$VEGA" up
  assert_recreated "the image changes from darthjee/vega-standalone:0.0.1 to $IMAGE"

  run "$VEGA" up --offline
  assert_recreated "the image changes from $IMAGE to $IMAGE-offline"

  stamped_client
  STUB_IMAGE="$IMAGE@sha256:other" run "$VEGA" up
  assert_recreated "the image changes from $IMAGE@sha256:other to $IMAGE@sha256:aaa"
}

@test "a foreign image is recreated with a warning" {
  running_instance
  export STUB_IMAGE=other/image:1

  run "$VEGA" up

  [[ "$output" == *"warning: the running instance uses other/image:1"* ]]
  assert_recreated "replacing other/image:1 with $IMAGE"
}

@test "a different port, bind, cookie mode or base URL recreates the instance" {
  running_instance

  run "$VEGA" up -p 4000
  assert_recreated "the port changes to 4000"

  run "$VEGA" up --bind 0.0.0.0
  assert_recreated "the bind address changes to 0.0.0.0"

  STUB_ENV="FRONTEND_BASE_URL=http://127.0.0.1:3000" run "$VEGA" up
  assert_recreated "the cookie mode changes to loopback"

  STUB_ENV="VEGA_COOKIE_SECURE=loopback
FRONTEND_BASE_URL=http://vega.lan" run "$VEGA" up
  assert_recreated "the base URL changes to http://127.0.0.1:3000"
}

@test "an empty published address means every interface" {
  running_instance
  export STUB_BIND=""
  export STUB_ENV="VEGA_COOKIE_SECURE=loopback
FRONTEND_BASE_URL=http://127.0.0.1:3000"

  run "$VEGA" up --bind 0.0.0.0

  [ "$status" -eq 0 ]
  [[ "$output" == *"already running"* ]]
}

@test "a state docker inspect cannot read counts as different" {
  running_instance

  for field in Config.Image HostPort HostIp Config.Env; do
    echo "$field"
    STUB_UNREADABLE="$field" run "$VEGA" up
    assert_recreated "the "
  done
}

@test "a failing vault down stops before the start" {
  running_instance
  export STUB_VAULT_STATUS_down=1

  run "$VEGA" up -p 4000

  [ "$status" -eq 1 ]
  [[ "$(stub_calls vault | tr '\n' ' ')" != *"call up"* ]]
}

@test "a busy port shows Vault's error and a hint" {
  export STUB_VAULT_STATUS_up=1
  export STUB_VAULT_STDERR_up="docker: Bind for 127.0.0.1:3000 failed: port is already allocated."

  run --separate-stderr "$VEGA" up

  [ "$status" -eq 1 ]
  [[ "$stderr" == *"port is already allocated"* ]]
  [[ "$stderr" == *"vega: hint: use 'vega up -p PORT' or set port="* ]]
  [[ "$output" != *"is starting"* ]]
  [ -z "$(ls -A "$TMPDIR")" ]
}

@test "other Vault errors are shown with Vault's exit status" {
  for message in "vault: error: rootless Docker is not supported" \
    "vault: error: --runtime=sysbox requested but sysbox-runc is not available"; do
    export STUB_VAULT_STATUS_up=1 STUB_VAULT_STDERR_up="$message"

    run --separate-stderr "$VEGA" up

    [ "$status" -eq 1 ]
    [ "$stderr" = "$message" ]
  done

  export STUB_VAULT_STATUS_up=130 STUB_VAULT_STDERR_up=""
  run "$VEGA" up -f
  [ "$status" -eq 130 ]
}

@test "a port with leading zeros is normalized and does not recreate" {
  running_instance

  run "$VEGA" up -p 03000
  [ "$status" -eq 0 ]
  [[ "$output" == *"vega is already running at http://127.0.0.1:3000"* ]]

  write_config "port=03000"
  run "$VEGA" up
  [ "$status" -eq 0 ]
  [[ "$output" == *"vega is already running at http://127.0.0.1:3000"* ]]
}

@test "a port with leading zeros is published as a decimal number" {
  run "$VEGA" up -p 08080

  [ "$status" -eq 0 ]
  [[ "$(stub_calls vault)" == *"127.0.0.1:8080:80"* ]]
  [[ "$output" == *"http://127.0.0.1:8080"* ]]
}
