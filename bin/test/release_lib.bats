#!/usr/bin/env bats

# bin/lib/release.sh with stubbed `docker` and `git`. Runs on bash 3.2.

load release_helper

REF="darthjee/vega:1.2.3"

setup() {
  setup_release
}

# Runs a function of the library in a strict shell, as the release scripts do.
lib() {
  bash -c 'set -euo pipefail; . "$TREE/bin/lib/release.sh"; "$@"' lib "$@"
}

@test "skips with a marker when a Docker Hub credential is missing" {
  for variable in DOCKER_HUB_USERNAME DOCKER_HUB_PASSWORD; do
    rm -rf "$TREE/release"

    run env -u "$variable" bash -c \
      '. "$TREE/bin/lib/release.sh"; require_docker_hub_credentials; echo published'

    [ "$status" -eq 0 ]
    [[ "$output" == *"publishing is skipped"* ]]
    [[ "$output" != *published* ]]
    [ -f "$TREE/release/skipped" ]
  done
}

@test "goes on when both credentials are set" {
  run lib require_docker_hub_credentials

  [ "$status" -eq 0 ]
  [ ! -e "$TREE/release/skipped" ]
}

@test "accepts a tag equal to every version" {
  run lib check_release_tag

  [ "$status" -eq 0 ]
}

@test "refuses a tag that is not x.y.z" {
  CIRCLE_TAG=v1.2.3 run lib check_release_tag

  [ "$status" -ne 0 ]
  [[ "$output" == *"not an x.y.z release tag"* ]]
}

@test "refuses a tag that differs from the backend version" {
  CIRCLE_TAG=1.2.4 run lib check_release_tag

  [ "$status" -ne 0 ]
  [[ "$output" == *"backend/package.json"* ]]
}

@test "refuses a tag that differs from a stamp" {
  for file in standalone/bin/vega standalone/install.sh; do
    cp "$TREE/$file" "$BATS_TEST_TMPDIR/original"
    echo 'VEGA_VERSION="0.0.9"' >"$TREE/$file"

    run lib check_release_tag

    [ "$status" -ne 0 ]
    [[ "$output" == *"stamped in $file"* ]]
    cp "$BATS_TEST_TMPDIR/original" "$TREE/$file"
  done
}

@test "logs in with the password on stdin" {
  run lib docker_login

  [ "$status" -eq 0 ]
  [ "$(cat "$STUB_LOG_DIR/docker_password")" = "hub-password" ]
  [[ "$(stub_calls docker)" != *hub-password* ]]
}

@test "creates the builder from the pinned images" {
  run lib setup_builder

  [ "$status" -eq 0 ]
  calls="$(stub_calls docker)"
  [[ "$calls" == *"$(sed -n 's/^binfmt=//p' "$TREE/images")
--install
all"* ]]
  [[ "$calls" == *"image=$(sed -n 's/^buildkit=//p' "$TREE/images")"* ]]
}

@test "prints the digest of an existing tag" {
  export STUB_EXISTING="$REF $(digest_of a)"

  run lib existing_digest "$REF"

  [ "$status" -eq 0 ]
  [ "$output" = "$(digest_of a)" ]
}

@test "prints nothing for a tag that is not found" {
  run lib existing_digest "$REF"

  [ "$status" -eq 0 ]
  [ -z "$output" ]
}

@test "fails on any other inspection error" {
  export STUB_INSPECT_ERROR="ERROR: unexpected status: 500 Internal Server Error"

  run lib existing_digest "$REF"

  [ "$status" -ne 0 ]
  [[ "$output" == *"Could not inspect $REF"* ]]
}

@test "does not take a missing helper for a missing tag" {
  export STUB_INSPECT_ERROR="docker-credential-desktop: not found"

  run lib existing_digest "$REF"

  [ "$status" -ne 0 ]
}

@test "writes and reads a digest file" {
  lib write_digest vega "$(digest_of b)"

  run lib read_digest vega

  [ "$status" -eq 0 ]
  [ "$output" = "$(digest_of b)" ]
}

@test "refuses a missing or malformed digest" {
  run lib write_digest vega sha256:short
  [ "$status" -ne 0 ]
  [ ! -e "$TREE/release/vega.digest" ]

  run lib read_digest vega
  [ "$status" -ne 0 ]

  mkdir -p "$TREE/release"
  echo "latest" >"$TREE/release/vega.digest"
  run lib read_digest vega
  [ "$status" -ne 0 ]
}

@test "picks the highest tag by numeric fields" {
  export STUB_GIT_TAGS="1.9.0
1.10.0
1.2.30
v9.0.0
10.0.0-rc1"

  run lib highest_tag

  [ "$status" -eq 0 ]
  [ "$output" = "1.10.0" ]
}

@test "fails when the tags cannot be fetched" {
  export STUB_GIT_FETCH_STATUS=1

  run lib highest_tag

  [ "$status" -ne 0 ]
  [[ "$output" == *"Could not fetch"* ]]
}
