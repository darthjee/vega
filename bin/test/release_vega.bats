#!/usr/bin/env bats

# bin/release_vega.sh with stubbed `docker`. Runs on bash 3.2.

load release_helper

REF="darthjee/vega:1.2.3"

setup() {
  setup_release
  export STUB_AMD64_DIGEST="$(digest_of a)"
  export STUB_ARM64_DIGEST="$(digest_of b)"
  export STUB_CREATE_DIGEST="$(digest_of c)"
}

release() {
  run bash "$TREE/bin/release_vega.sh"
}

recorded() {
  cat "$TREE/release/vega.digest"
}

@test "skips without the Docker Hub credentials" {
  unset DOCKER_HUB_PASSWORD

  release

  [ "$status" -eq 0 ]
  [[ "$output" == *"publishing is skipped"* ]]
  [ -z "$(stub_calls docker)" ]
}

@test "fails on a version mismatch before any push" {
  export CIRCLE_TAG=1.2.4

  release

  [ "$status" -ne 0 ]
  [ -z "$(stub_calls docker)" ]
}

@test "pushes each architecture from its own base and joins them" {
  base=$(sed -n 's/^production_vega-base=//p' "$TREE/version")

  release

  [ "$status" -eq 0 ]
  calls="$(stub_calls docker)"
  [[ "$calls" == *"linux/amd64
-f
dockerfiles/production_vega/Dockerfile
--build-arg
BASE_VERSION=$base
--provenance=false"* ]]
  [[ "$calls" == *"linux/arm64
-f
dockerfiles/production_vega/Dockerfile
--build-arg
BASE_VERSION=$base-arm64
--provenance=false"* ]]
  [[ "$calls" == *"create
-t
$REF
darthjee/vega@$(digest_of a)
darthjee/vega@$(digest_of b)"* ]]
  [[ "$calls" != *latest* ]]
  [ "$(recorded)" = "$(digest_of c)" ]
}

@test "does not push an existing tag and reuses its digest" {
  export STUB_EXISTING="$REF $(digest_of d)"

  release

  [ "$status" -eq 0 ]
  [ "$(recorded)" = "$(digest_of d)" ]
  refute_publish
}

@test "fails on an inspection error without pushing" {
  export STUB_INSPECT_ERROR="ERROR: unauthorized"

  release

  [ "$status" -ne 0 ]
  [ ! -e "$TREE/release/vega.digest" ]
  refute_publish
}

@test "does not create the tag when a build fails" {
  export STUB_DOCKER_FAIL="linux/arm64"

  release

  [ "$status" -ne 0 ]
  refute_tag_created
  [ ! -e "$TREE/release/vega.digest" ]
}

@test "does not create the tag from a malformed build digest" {
  export STUB_ARM64_DIGEST=""

  release

  [ "$status" -ne 0 ]
  refute_tag_created
}
