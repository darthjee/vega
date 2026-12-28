#!/usr/bin/env bash
# Publishes the assets of the GitHub release of the tag: the client stamped with
# the digests of both standalone images, the installer, config.example and
# SHA256SUMS. The files of the repository are never changed. Needs
# GITHUB_TOKEN, release/standalone.digest and
# release/standalone-offline.digest. Run by the release-standalone-assets
# CircleCI job; bash 3.2.
# See docs/agents/specs/standalone-distribution/releases.md#published-assets.
set -euo pipefail

# shellcheck source=bin/lib/release.sh
. "$(dirname "${BASH_SOURCE[0]}")/lib/release.sh"

GITHUB_REPOSITORY="darthjee/vega"
ASSETS_DIR=""

# Fills the empty <name>="" line of a staged file with a digest. Fails when the
# line is absent, repeated or left empty.
# usage: stamp_digest <file> <name> <digest>
function stamp_digest() {
  local file=$1
  local name=$2
  local digest=$3

  if [ "$(grep -cxF "${name}=\"\"" "$file" || true)" != "1" ]; then
    echo "Expected exactly one empty ${name} line in ${file##*/}." >&2
    return 1
  fi

  sed "s/^${name}=\"\"\$/${name}=\"${digest}\"/" "$file" > "$file.stamped" || return 1
  # Writing through the existing file keeps its mode
  cat "$file.stamped" > "$file" || return 1
  rm -f "$file.stamped"

  if [ "$(grep -cxF "${name}=\"${digest}\"" "$file" || true)" != "1" ]; then
    echo "${name} is not stamped in ${file##*/}." >&2
    return 1
  fi
}

# Writes the four assets into ASSETS_DIR.
# usage: stage_assets <online digest> <offline digest>
function stage_assets() {
  cp standalone/bin/vega standalone/install.sh standalone/config.example "$ASSETS_DIR/"
  stamp_digest "$ASSETS_DIR/vega" VEGA_IMAGE_DIGEST "$1"
  stamp_digest "$ASSETS_DIR/vega" VEGA_IMAGE_DIGEST_OFFLINE "$2"

  # Bare file names, as a user downloads them
  (cd "$ASSETS_DIR" && sha256sum vega install.sh config.example > SHA256SUMS)
}

# Creates the GitHub release of the tag when it is missing, never as the latest
# one: main marks it after the upload. An existing release keeps its notes.
function ensure_release() {
  local output

  if gh release view "$CIRCLE_TAG" --repo "$GITHUB_REPOSITORY" > /dev/null 2>&1; then
    return 0
  fi

  if output=$(gh release create "$CIRCLE_TAG" --repo "$GITHUB_REPOSITORY" \
    --verify-tag --title "$CIRCLE_TAG" --notes "vega $CIRCLE_TAG" \
    --latest=false 2>&1); then
    printf '%s\n' "$output"
    return 0
  fi

  case "$output" in
    *"already exists"* | *already_exists*) return 0 ;;
  esac

  echo "Could not create the release ${CIRCLE_TAG}: ${output}" >&2
  return 1
}

function remove_assets() {
  [ -z "$ASSETS_DIR" ] || rm -rf "$ASSETS_DIR"
}

function main() {
  local online offline highest

  require_docker_hub_credentials

  if [ -z "${GITHUB_TOKEN:-}" ]; then
    echo "GITHUB_TOKEN is not set: the assets cannot be published." >&2
    return 1
  fi

  cd "$ROOT_DIR"
  check_release_tag
  online=$(read_digest standalone)
  offline=$(read_digest standalone-offline)
  # Before any write: a failed tag fetch publishes nothing
  highest=$(highest_tag)

  trap remove_assets EXIT
  ASSETS_DIR=$(mktemp -d "${TMPDIR:-/tmp}/vega-assets.XXXXXX")

  stage_assets "$online" "$offline"
  ensure_release
  gh release upload "$CIRCLE_TAG" \
    "$ASSETS_DIR/vega" \
    "$ASSETS_DIR/install.sh" \
    "$ASSETS_DIR/config.example" \
    "$ASSETS_DIR/SHA256SUMS" \
    --repo "$GITHUB_REPOSITORY" --clobber

  # Only the highest tag may become the latest release, which
  # `releases/latest/download` follows, and only once its assets are there
  if [ "$highest" = "$CIRCLE_TAG" ]; then
    gh release edit "$CIRCLE_TAG" --repo "$GITHUB_REPOSITORY" --latest
  fi

  echo "Published the assets of ${CIRCLE_TAG}."
}

main "$@"
