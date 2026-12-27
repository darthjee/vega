#!/usr/bin/env bats

# The down, logs and status commands and their preflight.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
}

@test "down calls vault down with the default stop timeout" {
  run "$VEGA" down

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" down --name vega --stop-timeout 60
  [ "$(cat "$STUB_LOG_DIR/vault.cwd")" = "$(cd "$HOME/.vega" && pwd -P)" ]
  [ "$(file_mode "$HOME/.vega")" = "drwx------" ]
}

@test "down takes the stop timeout from the config" {
  write_config "stop-timeout=5"

  run "$VEGA" down

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" down --name vega --stop-timeout 5
}

@test "down of a missing instance is not an error" {
  export STUB_VAULT_OUTPUT_down="vault-vega does not exist"

  run "$VEGA" down

  [ "$status" -eq 0 ]
  [[ "$output" == *"does not exist"* ]]
}

@test "a failing vault down exits 1" {
  export STUB_VAULT_STATUS_down=2

  run "$VEGA" down

  [ "$status" -eq 1 ]
}

@test "logs passes through to vault logs, without reading the config" {
  write_config "nonsense"

  run "$VEGA" logs

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" logs --name vega
}

@test "logs -f follows" {
  run "$VEGA" logs -f

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" logs --name vega -f
}

@test "down, logs and status reject unknown options" {
  for command in down logs status; do
    run --separate-stderr "$VEGA" "$command" --nope

    [ "$status" -eq 2 ]
    [[ "$stderr" == *"unknown option for '$command': --nope"* ]]
  done
  refute_calls vault
  refute_calls docker
}

@test "status of a missing instance prints vault status and exits 0" {
  export STUB_VAULT_OUTPUT_status="state:    not found"
  write_config "nonsense"

  run "$VEGA" status

  [ "$status" -eq 0 ]
  [ "$output" = "state:    not found" ]
  assert_calls vault "--- call" status --name vega
  refute_calls curl
}

@test "status of a stopped instance skips the services and the probe" {
  export STUB_RUNNING=false

  run "$VEGA" status

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" status --name vega
  refute_calls curl
}

@test "status shows the services and the version, never the body" {
  export STUB_RUNNING=true STUB_PORT=4321
  export STUB_CURL_OUTPUT='{"status":"ok","app":"vega","version":"1.2.3","extra":"private-body"}'

  run "$VEGA" status

  [ "$status" -eq 0 ]
  assert_calls vault "--- call" status --name vega "--- call" compose --name vega ps
  [[ "$output" == *"vega 1.2.3 answers at http://127.0.0.1:4321"* ]]
  [[ "$output" != *private-body* ]]
  assert_calls curl "--- call" -q -fsS --noproxy "*" --connect-timeout 2 --max-time 5 \
    http://127.0.0.1:4321/health.json
}

@test "status probes the published address" {
  export STUB_RUNNING=true STUB_CURL_OUTPUT='{"app":"vega","version":"1.2.3"}'

  STUB_BIND=192.168.1.10 run "$VEGA" status
  [[ "$output" == *"http://192.168.1.10:3000"* ]]

  STUB_BIND=0.0.0.0 run "$VEGA" status
  [[ "$output" == *"http://127.0.0.1:3000"* ]]

  STUB_BIND="" run "$VEGA" status
  [[ "$output" == *"http://127.0.0.1:3000"* ]]
}

@test "status warns when the probe fails" {
  export STUB_RUNNING=true STUB_CURL_STATUS=7

  run "$VEGA" status

  [ "$status" -eq 0 ]
  [[ "$output" == *"does not answer yet"* ]]
}

@test "status does not trust or print the answer of another application" {
  export STUB_RUNNING=true STUB_CURL_OUTPUT='{"app":"other","version":"9.9.9","x":"private-body"}'

  run "$VEGA" status

  [ "$status" -eq 0 ]
  [[ "$output" == *"did not identify itself as vega"* ]]
  [[ "$output" != *private-body* ]]
  [[ "$output" != *9.9.9* ]]
}

@test "status goes on when the services cannot be listed" {
  export STUB_RUNNING=true STUB_VAULT_STATUS_compose=1
  export STUB_CURL_OUTPUT='{"app":"vega","version":"1.2.3"}'

  run "$VEGA" status

  [ "$status" -eq 0 ]
  [[ "$output" == *"could not list the inner services"* ]]
  [[ "$output" == *"vega 1.2.3"* ]]
}

@test "without curl status skips the probe with a warning" {
  export STUB_RUNNING=true
  without_commands curl

  run "$VEGA" status

  [ "$status" -eq 0 ]
  [[ "$output" == *"curl not found in PATH; skipping the health probe"* ]]
}

@test "a missing docker is refused" {
  without_commands docker

  for command in down logs status; do
    run --separate-stderr "$VEGA" "$command"

    [ "$status" -eq 1 ]
    [[ "$stderr" == *"docker not found"* ]]
    [[ "$stderr" == *"vega: hint: install Docker"* ]]
  done
  refute_calls vault
  [ ! -e "$HOME/.vega" ]
}

@test "an unreachable docker daemon is refused" {
  export STUB_DOCKER_INFO_STATUS=1

  for command in down logs status; do
    run --separate-stderr "$VEGA" "$command"

    [ "$status" -eq 1 ]
    [[ "$stderr" == *"cannot reach the Docker daemon"* ]]
    [[ "$stderr" == *"vega: hint: start Docker"* ]]
  done
  refute_calls vault
  [ ! -e "$HOME/.vega" ]
}

@test "a missing vault is refused with the installer hint" {
  without_commands vault

  for command in down logs status; do
    run --separate-stderr "$VEGA" "$command"

    [ "$status" -eq 1 ]
    [[ "$stderr" == *"vault not found"* ]]
    [[ "$stderr" == *"releases/latest/download/install.sh"* ]]
  done
  [ ! -e "$HOME/.vega" ]
}
