#!/usr/bin/env bash
# Publishes darthjee/vega:<v>, a multi-arch production backend image, and
# records its digest in release/vega.digest. An existing tag is never pushed
# again. Run by the release-vega CircleCI job; bash 3.2.
# See docs/agents/specs/standalone-distribution/releases.md.
set -euo pipefail

# shellcheck source=bin/lib/release.sh
. "$(dirname "${BASH_SOURCE[0]}")/lib/release.sh"

APP_REPOSITORY="darthjee/vega"
METADATA_DIR=""

# Builds and pushes one architecture by digest only, and prints that digest.
# usage: push_arch <arch>
function push_arch() {
  local arch=$1
  local metadata="$METADATA_DIR/$arch.json"
  local version digest

  version=$(base_version production_vega-base "$arch") || return 1

  docker buildx build \
    --platform "linux/$arch" \
    -f dockerfiles/production_vega/Dockerfile \
    --build-arg "BASE_VERSION=$version" \
    --provenance=false \
    --output "type=image,name=${APP_REPOSITORY},push-by-digest=true,name-canonical=true,push=true" \
    --metadata-file "$metadata" \
    . >&2 || return 1

  digest=$(sed -n 's/.*"containerimage\.digest"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' \
    "$metadata") || return 1

  if ! is_digest "$digest"; then
    echo "No image digest for linux/${arch} in the build metadata." >&2
    return 1
  fi

  printf '%s\n' "$digest"
}

function remove_metadata() {
  [ -z "$METADATA_DIR" ] || rm -rf "$METADATA_DIR"
}

function main() {
  local ref digest amd64 arm64

  require_docker_hub_credentials

  cd "$ROOT_DIR"
  check_release_tag
  docker_login

  ref="${APP_REPOSITORY}:${CIRCLE_TAG}"
  digest=$(existing_digest "$ref")

  if [ -n "$digest" ]; then
    write_digest vega "$digest"
    echo "${ref} already exists (${digest}): nothing is pushed."
    return 0
  fi

  setup_builder

  trap remove_metadata EXIT
  METADATA_DIR=$(mktemp -d "${TMPDIR:-/tmp}/vega-release.XXXXXX")

  amd64=$(push_arch amd64)
  arm64=$(push_arch arm64)

  docker buildx imagetools create -t "$ref" \
    "${APP_REPOSITORY}@${amd64}" "${APP_REPOSITORY}@${arm64}"

  digest=$(existing_digest "$ref")

  if [ -z "$digest" ]; then
    echo "${ref} is not found after its push." >&2
    return 1
  fi

  write_digest vega "$digest"
  echo "Published ${ref} (${digest})."
}

main "$@"
