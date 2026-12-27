#!/usr/bin/env bash
# Saves one platform of a multi-arch image as a tarball. Sourced by the
# standalone build script; bash 3.2, needs only docker.
# See docs/agents/specs/standalone-distribution/images.md.

# Prints the digest of the linux/<arch> manifest of an index reference. Fails
# unless the index holds exactly one.
# usage: platform_digest <ref> <arch>
function platform_digest() {
  local ref=$1
  local arch=$2
  local manifests matches

  if ! manifests=$(docker buildx imagetools inspect "$ref" --format \
    '{{range .Manifest.Manifests}}{{.Platform.OS}}/{{.Platform.Architecture}} {{.Digest}}{{println}}{{end}}'); then
    echo "Could not inspect ${ref}." >&2
    return 1
  fi

  matches=$(printf '%s\n' "$manifests" | sed -n "s|^linux/${arch} \(sha256:[0-9a-f]*\)\$|\1|p")

  if [ -z "$matches" ]; then
    echo "No linux/${arch} manifest in ${ref}." >&2
    return 1
  fi

  if [ "$(printf '%s\n' "$matches" | wc -l)" -ne 1 ]; then
    echo "More than one linux/${arch} manifest in ${ref}." >&2
    return 1
  fi

  printf '%s\n' "$matches"
}

# Pulls the linux/<arch> manifest of <repo>:<tag>@sha256:<index digest>, tags it
# <repo>:<tag> and saves it to <file>.
# usage: save_platform_image <ref> <arch> <file>
function save_platform_image() {
  local ref=$1
  local arch=$2
  local file=$3
  local tagged repo digest actual

  tagged=${ref%@*}
  repo=${tagged%:*}
  digest=$(platform_digest "$ref" "$arch") || return 1

  docker pull "${repo}@${digest}" || return 1
  docker tag "${repo}@${digest}" "$tagged" || return 1

  actual=$(docker image inspect -f '{{.Architecture}}' "$tagged") || return 1

  if [ "$actual" != "$arch" ]; then
    echo "${tagged} is ${actual}, expected ${arch}." >&2
    return 1
  fi

  docker save -o "$file" "$tagged"
}
