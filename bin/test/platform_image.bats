#!/usr/bin/env bats

# bin/lib/platform_image.sh with a stubbed `docker`. Needs no Docker and runs on
# bash 3.2; writes only under $BATS_TEST_TMPDIR.

REF="darthjee/tent:1.5.0@sha256:index"

setup() {
  export STUB_CALLS="$BATS_TEST_TMPDIR/calls"
  export STUB_MANIFESTS="linux/amd64 sha256:aaa
linux/arm64 sha256:bbb
unknown/unknown sha256:ccc
"
  export STUB_ARCH="arm64"
  export STUB_INSPECT_STATUS=0

  mkdir -p "$BATS_TEST_TMPDIR/bin"
  cat > "$BATS_TEST_TMPDIR/bin/docker" <<'STUB'
#!/usr/bin/env bash
case "$1 $2" in
  "buildx imagetools")
    [ "$STUB_INSPECT_STATUS" -eq 0 ] || exit "$STUB_INSPECT_STATUS"
    printf '%s' "$STUB_MANIFESTS"
    ;;
  "image inspect")
    echo "$STUB_ARCH"
    ;;
  *)
    echo "$*" >> "$STUB_CALLS"
    ;;
esac
STUB
  chmod +x "$BATS_TEST_TMPDIR/bin/docker"
  export PATH="$BATS_TEST_TMPDIR/bin:$PATH"

  . "$BATS_TEST_DIRNAME/../lib/platform_image.sh"
}

calls() {
  cat "$STUB_CALLS" 2> /dev/null || true
}

@test "pulls, tags and saves the manifest of the architecture" {
  run save_platform_image "$REF" arm64 "$BATS_TEST_TMPDIR/tent.tar"

  [ "$status" -eq 0 ]
  expected="pull darthjee/tent@sha256:bbb
tag darthjee/tent@sha256:bbb darthjee/tent:1.5.0
save -o $BATS_TEST_TMPDIR/tent.tar darthjee/tent:1.5.0"
  [ "$(calls)" = "$expected" ]
}

@test "fails when no manifest matches the architecture" {
  export STUB_MANIFESTS="linux/amd64 sha256:aaa
"

  run save_platform_image "$REF" arm64 "$BATS_TEST_TMPDIR/tent.tar"

  [ "$status" -ne 0 ]
  [[ "$output" == *"No linux/arm64 manifest"* ]]
  [ -z "$(calls)" ]
}

@test "fails when two manifests match the architecture" {
  export STUB_MANIFESTS="linux/arm64 sha256:aaa
linux/arm64 sha256:bbb
"

  run save_platform_image "$REF" arm64 "$BATS_TEST_TMPDIR/tent.tar"

  [ "$status" -ne 0 ]
  [[ "$output" == *"More than one linux/arm64 manifest"* ]]
  [ -z "$(calls)" ]
}

@test "does not save an image of another architecture" {
  export STUB_ARCH="amd64"

  run save_platform_image "$REF" arm64 "$BATS_TEST_TMPDIR/tent.tar"

  [ "$status" -ne 0 ]
  [[ "$output" == *"is amd64, expected arm64"* ]]
  [[ "$(calls)" != *"save "* ]]
}

@test "fails when the inspect fails" {
  export STUB_INSPECT_STATUS=1

  run save_platform_image "$REF" arm64 "$BATS_TEST_TMPDIR/tent.tar"

  [ "$status" -ne 0 ]
  [[ "$output" == *"Could not inspect"* ]]
  [ -z "$(calls)" ]
}
