#!/usr/bin/env bats

# bin/release_standalone.sh with stubbed `docker`, `git` and smoke test. Runs on
# bash 3.2.

load release_helper

APP="darthjee/vega"
IMAGE="darthjee/vega-standalone"

setup() {
  setup_release
  export STUB_ONLINE_DIGEST="$(digest_of a)"
  export STUB_OFFLINE_DIGEST="$(digest_of b)"
  export STUB_GIT_TAGS="1.2.2
1.2.3"

  mkdir -p "$TREE/release" "$TREE/standalone/scripts"
  digest_of c >"$TREE/release/vega.digest"

  cat >"$TREE/standalone/scripts/smoke_test.sh" <<'STUB'
#!/usr/bin/env bash
echo "$SMOKE_VERSION $*" >>"$STUB_LOG_DIR/smoke"
case "$*" in
  *"${STUB_SMOKE_FAIL:-none}"*) exit 1 ;;
esac
STUB
  chmod +x "$TREE/standalone/scripts/smoke_test.sh"
}

release() {
  run bash "$TREE/bin/release_standalone.sh"
}

recorded() {
  cat "$TREE/release/$1.digest"
}

# The number of `docker buildx build` calls of a target.
builds_of() {
  stub_calls docker | grep -cx -- "$1" || true
}

@test "skips without the Docker Hub credentials" {
  unset DOCKER_HUB_USERNAME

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

@test "fails without the digest of the application image" {
  rm "$TREE/release/vega.digest"

  release

  [ "$status" -ne 0 ]
  refute_publish
}

@test "builds, pushes and records both images" {
  release

  [ "$status" -eq 0 ]
  [ "$(builds_of standalone)" -eq 1 ]
  [ "$(builds_of standalone-offline)" -eq 1 ]
  calls="$(stub_calls docker)"
  [[ "$calls" == *"VEGA_IMAGE=$APP:1.2.3@$(digest_of c)"* ]]
  [[ "$calls" == *"VITE_BASE_VERSION=$(sed -n 's/^vite_vega-base=//p' "$TREE/version")
--platform
linux/amd64,linux/arm64
--provenance=false
--push"* ]]
  [[ "$calls" == *"--build-context
tarballs="* ]]
  [ "$(recorded standalone)" = "$(digest_of a)" ]
  [ "$(recorded standalone-offline)" = "$(digest_of b)" ]
}

@test "saves the tarballs of both architectures from the pushed application image" {
  release

  [ "$status" -eq 0 ]
  calls="$(stub_calls docker)"
  [[ "$calls" == *"pull
$APP@sha256:aaaa"* ]]
  [[ "$calls" == *"pull
$APP@sha256:bbbb"* ]]
  for arch in amd64 arm64; do
    for name in vega mysql tent; do
      printf '%s\n' "$calls" | grep -q "/$arch/$name\.tar$"
    done
  done
}

@test "smoke tests both images by digest" {
  release

  [ "$status" -eq 0 ]
  [ "$(cat "$STUB_LOG_DIR/smoke")" = "1.2.3 $IMAGE@$(digest_of a) online --static-only
1.2.3 $IMAGE@$(digest_of b) offline" ]
}

@test "moves the floating tags of the highest version" {
  release

  [ "$status" -eq 0 ]
  calls="$(stub_calls docker)"
  [[ "$calls" == *"create
-t
$APP:latest
$APP@$(digest_of c)"* ]]
  [[ "$calls" == *"create
-t
$IMAGE:latest
$IMAGE@$(digest_of a)"* ]]
  [[ "$calls" == *"create
-t
$IMAGE:latest-offline
$IMAGE@$(digest_of b)"* ]]
}

@test "does not push existing tags, and still smoke tests them" {
  export STUB_EXISTING="$IMAGE:1.2.3 $(digest_of d)
$IMAGE:1.2.3-offline $(digest_of e)"

  release

  [ "$status" -eq 0 ]
  [ "$(builds_of standalone)" -eq 0 ]
  [ "$(builds_of standalone-offline)" -eq 0 ]
  [ "$(recorded standalone)" = "$(digest_of d)" ]
  [ "$(recorded standalone-offline)" = "$(digest_of e)" ]
  grep -q "$(digest_of e) offline" "$STUB_LOG_DIR/smoke"
  [[ "$(stub_calls docker)" != *"--push"* ]]
}

@test "completes a half-finished release" {
  export STUB_EXISTING="$IMAGE:1.2.3 $(digest_of d)"

  release

  [ "$status" -eq 0 ]
  [ "$(builds_of standalone)" -eq 0 ]
  [ "$(builds_of standalone-offline)" -eq 1 ]
  [ "$(recorded standalone)" = "$(digest_of d)" ]
  [ "$(recorded standalone-offline)" = "$(digest_of b)" ]
}

@test "moves no floating tag when a smoke test fails" {
  export STUB_SMOKE_FAIL=offline

  release

  [ "$status" -ne 0 ]
  refute_tag_created
}

@test "moves no floating tag for a lower version" {
  export STUB_GIT_TAGS="1.2.3
1.10.0"

  release

  [ "$status" -eq 0 ]
  refute_tag_created
}

@test "moves no floating tag when the tags cannot be fetched" {
  export STUB_GIT_FETCH_STATUS=1

  release

  [ "$status" -ne 0 ]
  refute_tag_created
}
