#!/usr/bin/env bats

# scripts/bump_version.sh on a copy of the files it rewrites, with a stubbed
# `git`. Runs on bash 3.2; writes only under $BATS_TEST_TMPDIR.

REPO="$BATS_TEST_DIRNAME/../.."

setup() {
  export TREE="$BATS_TEST_TMPDIR/tree"
  mkdir -p "$TREE/frontend" "$TREE/backend" "$TREE/standalone/bin" "$BATS_TEST_TMPDIR/bin"

  cp "$REPO/README.md" "$TREE/README.md"
  cp "$REPO/frontend/package.json" "$TREE/frontend/package.json"
  cp "$REPO/backend/package.json" "$TREE/backend/package.json"
  cp "$REPO/standalone/bin/vega" "$TREE/standalone/bin/vega"
  cp "$REPO/standalone/install.sh" "$TREE/standalone/install.sh"
  chmod 755 "$TREE/standalone/bin/vega" "$TREE/standalone/install.sh"

  cat > "$BATS_TEST_TMPDIR/bin/git" <<'STUB'
#!/usr/bin/env bash
[ "$*" = "rev-parse --show-toplevel" ] || exit 1
echo "$TREE"
STUB
  chmod +x "$BATS_TEST_TMPDIR/bin/git"
  export PATH="$BATS_TEST_TMPDIR/bin:$PATH"
}

# Prints the version of the column-0 VEGA_VERSION stamp line of a file.
stamp() {
  sed -n 's/^VEGA_VERSION="\([0-9.]*\)"$/\1/p' "$1"
}

package_version() {
  sed -n 's/^[[:space:]]*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$1" | sed -n '1p'
}

@test "stamps every file with the given version" {
  run bash "$REPO/scripts/bump_version.sh" 7.8.9

  [ "$status" -eq 0 ]
  grep -qF '**Current Version:** [7.8.9](https://github.com/darthjee/vega/releases/tag/7.8.9)' "$TREE/README.md"
  grep -qF '**Next Release:** [7.8.10](https://github.com/darthjee/vega/compare/7.8.9...main)' "$TREE/README.md"
  [ "$(package_version "$TREE/frontend/package.json")" = "7.8.9" ]
  [ "$(package_version "$TREE/backend/package.json")" = "7.8.9" ]
  [ "$(stamp "$TREE/standalone/bin/vega")" = "7.8.9" ]
  [ "$(stamp "$TREE/standalone/install.sh")" = "7.8.9" ]
}

@test "keeps the override of the installer and the executable bits" {
  run bash "$REPO/scripts/bump_version.sh" 7.8.9

  [ "$status" -eq 0 ]
  grep -qxF 'requested_version="${VEGA_VERSION:-}"' "$TREE/standalone/install.sh"
  [ -x "$TREE/standalone/bin/vega" ]
  [ -x "$TREE/standalone/install.sh" ]
}

@test "the stamps of the repository equal the backend version" {
  version=$(package_version "$REPO/backend/package.json")

  [ -n "$version" ]
  [ "$(stamp "$REPO/standalone/bin/vega")" = "$version" ]
  [ "$(stamp "$REPO/standalone/install.sh")" = "$version" ]
}
