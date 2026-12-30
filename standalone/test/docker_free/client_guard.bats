#!/usr/bin/env bats

# The data version guard of `up`.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
}

# The volume exists and holds data of the given marker, when given.
with_data() {
  write_env
  export STUB_VOLUME=1
  [ "$#" -eq 0 ] || printf '%s\n' "$1" >"$HOME/.vega/data-version"
}

assert_older_client() {
  [ "$status" -eq 1 ]
  [[ "$stderr" == *"the data was used by vega $1"* ]]
  [[ "$stderr" == *"VEGA_VERSION=$1 bash"* ]]
}

@test "a client lower than the marker is refused" {
  local major minor patch
  IFS=. read -r major minor patch <<<"$(client_version)"

  for marker in 999.0.0 "$major.$minor.$((patch + 1))" "$major.$((minor + 1)).0"; do
    with_data "$marker"
    chmod 755 "$HOME/.vega"

    run --separate-stderr "$VEGA" up

    assert_older_client "$marker"
    [ "$(cat "$HOME/.vega/data-version")" = "$marker" ]
    [ "$(file_mode "$HOME/.vega")" = "drwxr-xr-x" ]
  done
}

@test "versions are compared as numbers, not as text" {
  local client="$BATS_TEST_TMPDIR/vega"
  sed 's/^VEGA_VERSION=.*/VEGA_VERSION="0.3.4"/' "$VEGA" >"$client"
  chmod 755 "$client"
  with_data 0.3.10

  run --separate-stderr "$client" up

  assert_older_client 0.3.10
}

@test "an equal or higher client is accepted" {
  for marker in "$(client_version)" 0.0.9 0.3.2; do
    with_data "$marker"

    run "$VEGA" up

    echo "$marker: $output"
    [ "$status" -eq 0 ]
  done
}

@test "a missing marker is accepted" {
  with_data

  run "$VEGA" up

  [ "$status" -eq 0 ]
}

@test "without the volume the marker is ignored, even a malformed one" {
  write_env
  for marker in 999.0.0 nonsense; do
    printf '%s\n' "$marker" >"$HOME/.vega/data-version"

    run "$VEGA" up

    [ "$status" -eq 0 ]
  done
}

@test "a malformed marker is refused with a hint" {
  for marker in nonsense 1.2 "1.2.3 4" $'1.2.3\n1.2.4' ""; do
    with_data "$marker"

    run --separate-stderr "$VEGA" up

    echo "$marker: $stderr"
    [ "$status" -eq 1 ]
    [[ "$stderr" == *"data-version does not hold a version"* ]]
    [[ "$stderr" == *"vega: hint: "* ]]
  done
}

@test "a client lower than the running image is refused, without stopping it" {
  for image in darthjee/vega-standalone:999.0.0 darthjee/vega-standalone:999.0.0-offline \
    "darthjee/vega-standalone:999.0.0@sha256:abc"; do
    with_data "$(client_version)"
    export STUB_RUNNING=true STUB_IMAGE="$image"

    run --separate-stderr "$VEGA" up

    assert_older_client 999.0.0
  done
  run grep -x down "$STUB_LOG_DIR/vault.log"
  [ "$status" -ne 0 ]
}

@test "a non-version or foreign running image leaves only the marker to decide" {
  export STUB_RUNNING=true
  for image in darthjee/vega-standalone:latest other/image:999.0.0; do
    export STUB_IMAGE="$image"
    with_data "$(client_version)"

    run "$VEGA" up
    echo "$image: $output"
    [ "$status" -eq 0 ]

    with_data 999.0.0
    run --separate-stderr "$VEGA" up
    assert_older_client 999.0.0
  done
}
