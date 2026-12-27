#!/usr/bin/env bats

# The base URL, the cookie mode and the exposure warnings of `up`.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
}

# Prints the base URL and cookie mode `up` settles on, for the given flags.
settled() {
  bash -c '. "$1"; shift; parse_up_flags "$@"; load_config; resolve_up
    check_up >&2; prepare_up >&2; printf "%s %s\n" "$UP_URL" "$UP_COOKIE_SECURE"' \
    _ "$VEGA" "$@"
}

@test "a loopback bind advertises 127.0.0.1 with loopback cookies and no warning" {
  write_env

  for bind in 127.0.0.1 127.0.0.2; do
    run --separate-stderr settled --bind "$bind"

    [ "$output" = "http://127.0.0.1:3000 loopback" ]
    [ -z "$stderr" ]
  done
}

@test "a LAN bind advertises its address, warns and explains the TLS proxy" {
  write_env

  run --separate-stderr settled --bind 192.168.1.10 -p 4000

  [ "$output" = "http://192.168.1.10:4000 loopback" ]
  [[ "$stderr" == *"the port is published on 192.168.1.10"* ]]
  [[ "$stderr" == *"TLS reverse proxy"* ]]
}

@test "0.0.0.0 advertises 127.0.0.1 and warns" {
  write_env
  write_config "bind=0.0.0.0"

  run --separate-stderr settled

  [ "$output" = "http://127.0.0.1:3000 loopback" ]
  [[ "$stderr" == *"the port is published on 0.0.0.0"* ]]
  [[ "$stderr" == *"TLS reverse proxy"* ]]
}

@test "an https base URL in vega.env gives Secure cookies, without the proxy hint" {
  write_env "FRONTEND_BASE_URL=https://vega.example.com"

  run --separate-stderr settled --bind 0.0.0.0

  [ "$output" = "https://vega.example.com true" ]
  [[ "$stderr" == *"the port is published on 0.0.0.0"* ]]
  [[ "$stderr" != *"TLS reverse proxy"* ]]
}

@test "an http base URL in vega.env is kept, with loopback cookies" {
  write_env "FRONTEND_BASE_URL=http://vega.lan"

  run --separate-stderr settled

  [ "$output" = "http://vega.lan loopback" ]
}

@test "an old Linux engine is warned about" {
  export STUB_ENGINE_VERSION=27.5.1

  run --separate-stderr "$VEGA" up

  [ "$status" -eq 0 ]
  [[ "$stderr" == *"Docker Engine 27.5.1"* ]]
  [[ "$stderr" == *"reached from the LAN"* ]]
}

@test "no engine warning on 28, on macOS or when the version cannot be read" {
  write_env

  STUB_ENGINE_VERSION=28.0.0 run --separate-stderr "$VEGA" up
  [ "$status" -eq 0 ]
  [ -z "$stderr" ]

  STUB_ENGINE_VERSION=20.0.0 STUB_UNAME_S=Darwin run --separate-stderr "$VEGA" up
  [ "$status" -eq 0 ]
  [ -z "$stderr" ]

  STUB_ENGINE_VERSION="" run --separate-stderr "$VEGA" up
  [ "$status" -eq 0 ]
  [ -z "$stderr" ]
}
