# Setup of the release script tests: a copy of the files the scripts read,
# stamped with a known version, and the stubs of bin/test/stubs first on PATH.
# Everything is written under $BATS_TEST_TMPDIR.

RELEASE_TEST_VERSION="1.2.3"

setup_release() {
  local repo file

  repo="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"

  export TREE="$BATS_TEST_TMPDIR/tree"
  export STUB_LOG_DIR="$BATS_TEST_TMPDIR/logs"
  export STUB_LIBRARY="$repo/standalone/test/helpers/stub_library.sh"

  mkdir -p "$TREE/bin/lib" "$TREE/backend" "$TREE/standalone/bin" "$STUB_LOG_DIR"

  cp "$repo"/bin/*.sh "$TREE/bin/"
  cp "$repo"/bin/lib/*.sh "$TREE/bin/lib/"
  cp "$repo/images" "$repo/version" "$TREE/"

  printf '{\n  "version": "%s"\n}\n' "$RELEASE_TEST_VERSION" >"$TREE/backend/package.json"

  for file in standalone/bin/vega standalone/install.sh; do
    sed "s/^VEGA_VERSION=\"[0-9.]*\"\$/VEGA_VERSION=\"$RELEASE_TEST_VERSION\"/" \
      "$repo/$file" >"$TREE/$file"
  done

  export PATH="$repo/bin/test/stubs:$PATH"
  export CIRCLE_TAG="$RELEASE_TEST_VERSION"
  export DOCKER_HUB_USERNAME="user"
  export DOCKER_HUB_PASSWORD="hub-password"
}

# A digest made of one repeated hexadecimal character.
digest_of() {
  printf 'sha256:'
  printf '%064d' 0 | tr 0 "$1"
  printf '\n'
}

# The logged calls of one stub, one marker or argument per line.
stub_calls() {
  [ ! -f "$STUB_LOG_DIR/$1.log" ] || cat "$STUB_LOG_DIR/$1.log"
}

# Fails when a call of the docker stub builds, pushes, saves or tags an image.
refute_publish() {
  local calls
  calls="$(stub_calls docker)"

  if printf '%s\n' "$calls" | grep -qxE 'build|push|create|save|tag'; then
    printf 'unexpected publication:\n%s\n' "$calls"
    return 1
  fi
}

# Fails when a tag was made with `docker buildx imagetools create`.
refute_tag_created() {
  local calls
  calls="$(stub_calls docker)"

  [[ "$calls" != *$'imagetools\ncreate'* ]] || {
    printf 'unexpected tag:\n%s\n' "$calls"
    return 1
  }
}
