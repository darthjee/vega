#!/usr/bin/env bash
# Builds the online and offline standalone images locally, for the architecture
# of the Docker host. Nothing is pushed. bash 3.2, needs only docker.
# See docs/agents/specs/standalone-distribution/images.md.
#
#   darthjee/vega:<v>                        inner application image
#   darthjee/dev_vega-standalone:<v>         online image
#   darthjee/dev_vega-standalone:<v>-offline offline image
#
# <v> is the version of backend/package.json. The steps are functions, so that
# sourcing this file builds nothing and they can be reused with other names.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STANDALONE_DOCKERFILE="dockerfiles/standalone/Dockerfile"
TARBALLS_DIR=""
# Command of the standalone builds; the release overrides it with `buildx`.
BUILD_COMMAND=(docker build)

# shellcheck source=bin/lib/platform_image.sh
. "$ROOT_DIR/bin/lib/platform_image.sh"

# Prints the value of a <key>=<value> line of a file of the repository root.
# usage: read_entry <file> <key>
function read_entry() {
  local value

  value=$(sed -n "s/^$2=//p" "$ROOT_DIR/$1")

  if [ -z "$value" ]; then
    echo "No '$2' entry in $1." >&2
    return 1
  fi

  printf '%s\n' "$value"
}

function backend_version() {
  local version

  version=$(sed -n 's/^[[:space:]]*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' \
    "$ROOT_DIR/backend/package.json" | sed -n '1p')

  if [ -z "$version" ]; then
    echo "No version found in backend/package.json." >&2
    return 1
  fi

  printf '%s\n' "$version"
}

function host_arch() {
  local arch

  arch=$(docker version --format '{{.Server.Arch}}')

  case "$arch" in
    amd64 | arm64) printf '%s\n' "$arch" ;;
    *)
      echo "Unsupported architecture: '${arch}'." >&2
      return 1
      ;;
  esac
}

# Prints the tag of a published base image for the architecture, from the root
# `version` file. Never `latest`.
# usage: base_version <image> <arch>
function base_version() {
  local version

  version=$(read_entry version "$1") || return 1
  [ "$2" = "arm64" ] && version="${version}-arm64"

  printf '%s\n' "$version"
}

# usage: build_app_image <tag> <arch>
function build_app_image() {
  local tag=$1
  local version

  version=$(base_version production_vega-base "$2")

  DOCKER_BUILDKIT=1 docker build \
    -f dockerfiles/production_vega/Dockerfile \
    --build-arg "BASE_VERSION=$version" \
    -t "$tag" .
}

# Builds a target of the standalone Dockerfile. Extra arguments are passed to
# `docker build`.
# usage: build_standalone_target <target> <tag> <vega image> <arch> [option...]
function build_standalone_target() {
  local target=$1
  local tag=$2
  local vega_image=$3
  local arch=$4
  local vault mysql tent vite_version
  shift 4

  vault=$(read_entry images vault)
  mysql=$(read_entry images mysql)
  tent=$(read_entry images tent)
  vite_version=$(base_version vite_vega-base "$arch")

  DOCKER_BUILDKIT=1 "${BUILD_COMMAND[@]}" \
    -f "$STANDALONE_DOCKERFILE" \
    --target "$target" \
    --build-arg "VAULT_IMAGE=$vault" \
    --build-arg "MYSQL_IMAGE=$mysql" \
    --build-arg "TENT_IMAGE=$tent" \
    --build-arg "VEGA_IMAGE=$vega_image" \
    --build-arg "VITE_BASE_VERSION=$vite_version" \
    "$@" \
    -t "$tag" .
}

# Writes <dir>/<arch>/{vega,mysql,tent}.tar. The application image must be
# present locally under <vega image>.
# usage: save_tarballs <dir> <vega image> <arch>
function save_tarballs() {
  local dir="$1/$3"
  local vega_image=$2
  local arch=$3

  mkdir -p "$dir"
  docker save -o "$dir/vega.tar" "$vega_image"
  save_platform_image "$(read_entry images mysql)" "$arch" "$dir/mysql.tar"
  save_platform_image "$(read_entry images tent)" "$arch" "$dir/tent.tar"
}

function remove_tarballs() {
  [ -z "$TARBALLS_DIR" ] || rm -rf "$TARBALLS_DIR"
}

function main() {
  local version arch app_image image

  cd "$ROOT_DIR"

  version=$(backend_version)
  arch=$(host_arch)
  app_image="darthjee/vega:$version"
  image="darthjee/dev_vega-standalone:$version"

  build_app_image "$app_image" "$arch"
  build_standalone_target standalone "$image" "$app_image" "$arch"

  trap remove_tarballs EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM
  TARBALLS_DIR=$(mktemp -d "${TMPDIR:-/tmp}/vega-standalone.XXXXXX")

  save_tarballs "$TARBALLS_DIR" "$app_image" "$arch"
  build_standalone_target standalone-offline "${image}-offline" "$app_image" "$arch" \
    --build-context "tarballs=$TARBALLS_DIR"

  echo "Built ${app_image}, ${image} and ${image}-offline (linux/${arch})."
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  main "$@"
fi
