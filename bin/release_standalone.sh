#!/usr/bin/env bash
# Publishes darthjee/vega-standalone:<v> and <v>-offline (multi-arch), smoke
# tests them and only then moves the floating tags. An existing version tag is
# never pushed again, so a re-run keeps the digests of the released clients.
# Needs release/vega.digest, and records release/standalone.digest and
# release/standalone-offline.digest. Run by the release-standalone CircleCI job;
# bash 3.2.
# See docs/agents/specs/standalone-distribution/releases.md.
set -euo pipefail

# Gives bin/build_standalone.sh too; `main` below replaces its own.
# shellcheck source=bin/lib/release.sh
. "$(dirname "${BASH_SOURCE[0]}")/lib/release.sh"

PLATFORMS="linux/amd64,linux/arm64"

# Builds one target for both architectures and pushes it. The frontend stage
# runs on the build platform, hence the amd64 base.
# usage: push_standalone <target> <ref> <vega image> [option...]
function push_standalone() {
  local target=$1
  local ref=$2
  local vega_image=$3
  shift 3

  BUILD_COMMAND=(docker buildx build)

  build_standalone_target "$target" "$ref" "$vega_image" amd64 \
    --platform "$PLATFORMS" --provenance=false --push "$@"
}

# Writes <tmp>/<arch>/{vega,mysql,tent}.tar for both architectures.
# usage: save_release_tarballs <vega image>
function save_release_tarballs() {
  local vega_image=$1
  local mysql tent arch dir

  mysql=$(read_entry images mysql)
  tent=$(read_entry images tent)

  for arch in amd64 arm64; do
    dir="$TARBALLS_DIR/$arch"
    mkdir -p "$dir"
    save_platform_image "$vega_image" "$arch" "$dir/vega.tar"
    save_platform_image "$mysql" "$arch" "$dir/mysql.tar"
    save_platform_image "$tent" "$arch" "$dir/tent.tar"
  done
}

# Smoke tests the pushed amd64 images, by digest.
# usage: smoke_test_release <vega digest> <online digest> <offline digest>
function smoke_test_release() {
  local app="${APP_REPOSITORY}@$1"
  local online="${STANDALONE_REPOSITORY}@$2"
  local offline="${STANDALONE_REPOSITORY}@$3"

  # The smoke test looks for secrets in the application image when it is there
  docker pull --platform linux/amd64 "$app"
  docker tag "$app" "${APP_REPOSITORY}:${CIRCLE_TAG}"
  docker pull --platform linux/amd64 "$online"
  docker pull --platform linux/amd64 "$offline"

  SMOKE_VERSION="$CIRCLE_TAG" standalone/scripts/smoke_test.sh "$online" online --static-only
  SMOKE_VERSION="$CIRCLE_TAG" standalone/scripts/smoke_test.sh "$offline" offline
}

# Moves `latest` and `latest-offline`, only for the highest release tag.
# usage: move_floating_tags <vega digest> <online digest> <offline digest>
function move_floating_tags() {
  local highest

  highest=$(highest_tag)

  if [ "$highest" != "$CIRCLE_TAG" ]; then
    echo "${CIRCLE_TAG} is not the highest tag (${highest}): the floating tags stay."
    return 0
  fi

  docker buildx imagetools create -t "${APP_REPOSITORY}:latest" "${APP_REPOSITORY}@$1"
  docker buildx imagetools create -t "${STANDALONE_REPOSITORY}:latest" \
    "${STANDALONE_REPOSITORY}@$2"
  docker buildx imagetools create -t "${STANDALONE_REPOSITORY}:latest-offline" \
    "${STANDALONE_REPOSITORY}@$3"
}

function main() {
  local vega_digest app_image online_ref offline_ref online offline

  require_docker_hub_credentials

  cd "$ROOT_DIR"
  check_release_tag
  docker_login

  vega_digest=$(read_digest vega)
  app_image="${APP_REPOSITORY}:${CIRCLE_TAG}@${vega_digest}"
  online_ref="${STANDALONE_REPOSITORY}:${CIRCLE_TAG}"
  offline_ref="${online_ref}-offline"
  online=$(existing_digest "$online_ref")
  offline=$(existing_digest "$offline_ref")

  if [ -z "$online" ] || [ -z "$offline" ]; then
    setup_builder
  fi

  if [ -z "$online" ]; then
    push_standalone standalone "$online_ref" "$app_image"
    online=$(pushed_digest "$online_ref")
  else
    echo "${online_ref} already exists (${online}): it is not pushed."
  fi

  if [ -z "$offline" ]; then
    trap remove_tarballs EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM
    TARBALLS_DIR=$(mktemp -d "${TMPDIR:-/tmp}/vega-standalone.XXXXXX")

    save_release_tarballs "$app_image"
    push_standalone standalone-offline "$offline_ref" "$app_image" \
      --build-context "tarballs=$TARBALLS_DIR"
    offline=$(pushed_digest "$offline_ref")
  else
    echo "${offline_ref} already exists (${offline}): it is not pushed."
  fi

  write_digest standalone "$online"
  write_digest standalone-offline "$offline"

  smoke_test_release "$vega_digest" "$online" "$offline"
  move_floating_tags "$vega_digest" "$online" "$offline"
}

main "$@"
