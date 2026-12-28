#!/usr/bin/env bats

# bin/release_standalone_assets.sh with stubbed `gh` and `git`. Runs on bash
# 3.2.

load release_helper

setup() {
  setup_release
  cp "$BATS_TEST_DIRNAME/../../standalone/config.example" "$TREE/standalone/"
  # As in the repository; the copies of the helper are not executable
  chmod 755 "$TREE/standalone/bin/vega"

  export GITHUB_TOKEN="github-token"
  export STUB_GIT_TAGS="1.2.2
1.2.3"

  mkdir -p "$TREE/release"
  digest_of a >"$TREE/release/standalone.digest"
  digest_of b >"$TREE/release/standalone-offline.digest"

  UPLOADS="$STUB_LOG_DIR/uploads"
}

release() {
  run bash "$TREE/bin/release_standalone_assets.sh"
}

refute_upload() {
  [ ! -e "$UPLOADS" ]
  [[ "$(stub_calls gh)" != *upload* ]]
}

@test "skips without the Docker Hub credentials, even without a token" {
  unset DOCKER_HUB_PASSWORD GITHUB_TOKEN

  release

  [ "$status" -eq 0 ]
  [[ "$output" == *"publishing is skipped"* ]]
  [ -z "$(stub_calls gh)" ]
}

@test "fails without the GitHub token" {
  unset GITHUB_TOKEN

  release

  [ "$status" -ne 0 ]
  [[ "$output" == *"GITHUB_TOKEN is not set"* ]]
  [ -z "$(stub_calls gh)" ]
}

@test "fails on a version mismatch before any publication" {
  export CIRCLE_TAG=1.2.4

  release

  [ "$status" -ne 0 ]
  [ -z "$(stub_calls gh)" ]
}

@test "fails on a missing digest" {
  for name in standalone standalone-offline; do
    mv "$TREE/release/$name.digest" "$BATS_TEST_TMPDIR/saved"

    release

    [ "$status" -ne 0 ]
    [ -z "$(stub_calls gh)" ]
    mv "$BATS_TEST_TMPDIR/saved" "$TREE/release/$name.digest"
  done
}

@test "fails on a malformed digest" {
  echo "sha256:short" >"$TREE/release/standalone-offline.digest"

  release

  [ "$status" -ne 0 ]
  [ -z "$(stub_calls gh)" ]
}

@test "publishes the four assets with the client stamped" {
  release

  [ "$status" -eq 0 ]
  [ "$(ls "$UPLOADS" | sort | tr '\n' ' ')" = "SHA256SUMS config.example install.sh vega " ]
  grep -qxF "VEGA_IMAGE_DIGEST=\"$(digest_of a)\"" "$UPLOADS/vega"
  grep -qxF "VEGA_IMAGE_DIGEST_OFFLINE=\"$(digest_of b)\"" "$UPLOADS/vega"
  [ -x "$UPLOADS/vega" ]
  cmp "$UPLOADS/install.sh" "$TREE/standalone/install.sh"
  cmp "$UPLOADS/config.example" "$TREE/standalone/config.example"
  [[ "$(stub_calls gh)" == *"--clobber"* ]]
}

@test "leaves the client of the repository unstamped" {
  release

  [ "$status" -eq 0 ]
  grep -qxF 'VEGA_IMAGE_DIGEST=""' "$TREE/standalone/bin/vega"
  grep -qxF 'VEGA_IMAGE_DIGEST_OFFLINE=""' "$TREE/standalone/bin/vega"
}

@test "writes checksums of the stamped client, with bare names" {
  release

  [ "$status" -eq 0 ]
  [ "$(sed 's/^[0-9a-f]*  //' "$UPLOADS/SHA256SUMS" | tr '\n' ' ')" = "vega install.sh config.example " ]
  (cd "$UPLOADS" && sha256sum -c SHA256SUMS)
}

@test "fails when a stamp line is absent or already filled" {
  for line in '' 'VEGA_IMAGE_DIGEST="sha256:old"'; do
    sed "s/^VEGA_IMAGE_DIGEST=\"\"\$/$line/" "$BATS_TEST_DIRNAME/../../standalone/bin/vega" |
      sed 's/^VEGA_VERSION="[0-9.]*"$/VEGA_VERSION="1.2.3"/' >"$TREE/standalone/bin/vega"

    release

    [ "$status" -ne 0 ]
    [[ "$output" == *"empty VEGA_IMAGE_DIGEST line"* ]]
    refute_upload
  done
}

@test "uploads to an existing release without creating it" {
  release

  [ "$status" -eq 0 ]
  [[ "$(stub_calls gh)" != *create* ]]
}

@test "creates the missing release of the highest tag" {
  export STUB_GH_VIEW_STATUS=1

  release

  [ "$status" -eq 0 ]
  calls="$(stub_calls gh)"
  [[ "$calls" == *"create
1.2.3
--repo
darthjee/vega
--verify-tag
--title
1.2.3
--notes
vega 1.2.3"* ]]
  [[ "$calls" == *"--latest=false"* ]]
}

@test "creates the release of a lower tag as not latest" {
  export STUB_GH_VIEW_STATUS=1
  export STUB_GIT_TAGS="1.2.3
1.10.0"

  release

  [ "$status" -eq 0 ]
  [[ "$(stub_calls gh)" == *"--latest=false"* ]]
}

@test "publishes nothing when the tags cannot be fetched" {
  export STUB_GIT_FETCH_STATUS=1

  release

  [ "$status" -ne 0 ]
  [[ "$(stub_calls gh)" != *create* ]]
  [[ "$(stub_calls gh)" != *edit* ]]
  refute_upload
}

@test "accepts a release that already exists on creation" {
  export STUB_GH_VIEW_STATUS=1
  export STUB_GH_CREATE_ERROR="HTTP 422: Release.tag_name already exists"

  release

  [ "$status" -eq 0 ]
  [ -f "$UPLOADS/vega" ]
}

@test "fails on any other creation error" {
  export STUB_GH_VIEW_STATUS=1
  export STUB_GH_CREATE_ERROR="HTTP 401: Bad credentials"

  release

  [ "$status" -ne 0 ]
  refute_upload
}

@test "marks the highest tag latest, after the upload" {
  release

  [ "$status" -eq 0 ]
  calls="$(stub_calls gh)"
  [[ "$calls" == *upload*"edit
1.2.3
--repo
darthjee/vega
--latest"* ]]
}

@test "marks a release created by this run latest" {
  export STUB_GH_VIEW_STATUS=1

  release

  [ "$status" -eq 0 ]
  [[ "$(stub_calls gh)" == *create*upload*edit* ]]
}

@test "does not mark the release of a lower tag latest" {
  export STUB_GIT_TAGS="1.2.3
1.10.0"

  release

  [ "$status" -eq 0 ]
  [ -f "$UPLOADS/vega" ]
  [[ "$(stub_calls gh)" != *edit* ]]
}

@test "does not mark the release latest when the upload fails" {
  export STUB_GH_UPLOAD_STATUS=1

  release

  [ "$status" -ne 0 ]
  [[ "$(stub_calls gh)" != *edit* ]]
}

@test "fails when the release cannot be marked latest" {
  export STUB_GH_EDIT_STATUS=1

  release

  [ "$status" -ne 0 ]
  [[ "$output" != *"Published the assets"* ]]
}

@test "uploads the same content on a re-run" {
  release
  [ "$status" -eq 0 ]
  mv "$UPLOADS" "$BATS_TEST_TMPDIR/first"

  release

  [ "$status" -eq 0 ]
  diff -r "$BATS_TEST_TMPDIR/first" "$UPLOADS"
}
