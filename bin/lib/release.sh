#!/usr/bin/env bash
# Helpers shared by the release scripts (bin/release_*.sh). Sourced; bash 3.2.
# Sourcing bin/build_standalone.sh gives ROOT_DIR, read_entry and
# backend_version, and builds nothing.
# See docs/agents/specs/standalone-distribution/releases.md.

# shellcheck source=bin/build_standalone.sh
. "$(dirname "${BASH_SOURCE[0]}")/../build_standalone.sh"

# Workspace shared by the release jobs: digests and the skip marker.
RELEASE_DIR="$ROOT_DIR/release"

APP_REPOSITORY="darthjee/vega"
STANDALONE_REPOSITORY="darthjee/vega-standalone"

# Ends the job successfully, before any build or push, without the Docker Hub
# credentials, leaving release/skipped for the jobs that follow.
function require_docker_hub_credentials() {
  if [ -n "${DOCKER_HUB_USERNAME:-}" ] && [ -n "${DOCKER_HUB_PASSWORD:-}" ]; then
    return 0
  fi

  mkdir -p "$RELEASE_DIR"
  : > "$RELEASE_DIR/skipped"
  echo "DOCKER_HUB_USERNAME or DOCKER_HUB_PASSWORD is not set: publishing is skipped."
  exit 0
}

# Prints the version of the column-0 VEGA_VERSION stamp line of a file of the
# repository.
# usage: stamped_version <file>
function stamped_version() {
  sed -n 's/^VEGA_VERSION="\([^"]*\)"$/\1/p' "$ROOT_DIR/$1"
}

# Fails unless CIRCLE_TAG is x.y.z and equals the backend version and the
# version stamped in the standalone client and installer.
function check_release_tag() {
  local tag=${CIRCLE_TAG:-}
  local version file

  if ! [[ "$tag" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "CIRCLE_TAG '${tag}' is not an x.y.z release tag." >&2
    return 1
  fi

  version=$(backend_version) || return 1

  if [ "$version" != "$tag" ]; then
    echo "Tag ${tag} does not match the version ${version} of backend/package.json." >&2
    return 1
  fi

  for file in standalone/bin/vega standalone/install.sh; do
    version=$(stamped_version "$file") || return 1

    if [ "$version" != "$tag" ]; then
      echo "Tag ${tag} does not match the version '${version}' stamped in ${file}." >&2
      return 1
    fi
  done
}

function docker_login() {
  printf '%s\n' "$DOCKER_HUB_PASSWORD" |
    docker login -u "$DOCKER_HUB_USERNAME" --password-stdin
}

# Registers QEMU and creates the multi-platform builder, both from the pins of
# the `images` file (they run privileged).
function setup_builder() {
  local binfmt buildkit

  binfmt=$(read_entry images binfmt) || return 1
  buildkit=$(read_entry images buildkit) || return 1

  docker run --privileged --rm "$binfmt" --install all || return 1
  docker buildx create --use --driver docker-container --driver-opt "image=$buildkit"
}

function is_digest() {
  [[ "$1" =~ ^sha256:[0-9a-f]{64}$ ]]
}

# Prints the digest of a <repo>:<tag> that exists, and nothing when the
# registry answers "not found". Any other error fails, so that a release tag is
# never pushed over by mistake.
# usage: existing_digest <ref>
function existing_digest() {
  local ref=$1
  local output

  # `{{println ...}}` and not the bare field: buildx answers the latter with its
  # whole default report.
  if output=$(docker buildx imagetools inspect "$ref" \
    --format '{{println .Manifest.Digest}}' 2>&1); then
    output=$(printf '%s\n' "$output" | sed -n '/^sha256:/p')

    if ! is_digest "$output"; then
      echo "No digest in the inspection of ${ref}." >&2
      return 1
    fi

    printf '%s\n' "$output"
    return 0
  fi

  case "$output" in
    *"${ref}: not found"*) return 0 ;;
  esac

  echo "Could not inspect ${ref}: ${output}" >&2
  return 1
}

# usage: write_digest <name> <digest>
function write_digest() {
  if ! is_digest "$2"; then
    echo "Malformed digest for $1: '$2'." >&2
    return 1
  fi

  mkdir -p "$RELEASE_DIR"
  printf '%s\n' "$2" > "$RELEASE_DIR/$1.digest"
}

# usage: read_digest <name>
function read_digest() {
  local file="$RELEASE_DIR/$1.digest"
  local digest

  if [ ! -f "$file" ]; then
    echo "Missing digest file: release/$1.digest." >&2
    return 1
  fi

  digest=$(cat "$file")

  if ! is_digest "$digest"; then
    echo "Malformed digest in release/$1.digest." >&2
    return 1
  fi

  printf '%s\n' "$digest"
}

# Prints the highest x.y.z git tag, compared field by field as numbers. A failed
# fetch is fatal: a stale list could move the floating tags back.
function highest_tag() {
  if ! git fetch --tags >&2; then
    echo "Could not fetch the git tags." >&2
    return 1
  fi

  git tag -l |
    sed -n '/^[0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*$/p' |
    sort -t. -k1,1n -k2,2n -k3,3n |
    sed -n '$p'
}

# Prints the digest of a <repo>:<tag> that was just pushed.
# usage: pushed_digest <ref>
function pushed_digest() {
  local digest

  digest=$(existing_digest "$1") || return 1

  if [ -z "$digest" ]; then
    echo "$1 is not found after its push." >&2
    return 1
  fi

  printf '%s\n' "$digest"
}
