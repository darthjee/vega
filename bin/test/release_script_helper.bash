# Harness of release_script.bats: a fixture repository with a local bare
# `origin` (real git, not the git stub of stubs/), and the gh and sleep stubs of
# release_script_stubs/ first on PATH. Everything is written under
# $BATS_TEST_TMPDIR.
# shellcheck disable=SC2034,SC2154 # variables used by the .bats file

REPO="$BATS_TEST_DIRNAME/../.."

setup() {
  STUB_BIN="$BATS_TEST_TMPDIR/bin"
  ORIGIN="$BATS_TEST_TMPDIR/origin.git"
  WORK="$BATS_TEST_TMPDIR/work"
  export GH_STUB_DIR="$BATS_TEST_TMPDIR/gh"
  mkdir -p "$STUB_BIN" "$GH_STUB_DIR"
  cp "$BATS_TEST_DIRNAME/release_script_stubs/gh" \
    "$BATS_TEST_DIRNAME/release_script_stubs/sleep" "$STUB_BIN/"
  chmod +x "$STUB_BIN"/*
  export PATH="$STUB_BIN:$PATH"
  export STUB_LOG="$BATS_TEST_TMPDIR/stub.log"
  : >"$STUB_LOG"
  export GIT_ORIGIN="$ORIGIN"
  unset RELEASE_POLL_INTERVAL RELEASE_POLL_TIMEOUT
  write_repository
}

# Fixture repository: the release scripts and every file the bump edits, at
# version 1.2.3 with Next Release 1.2.4, pushed to ORIGIN and tagged 1.2.3.
write_repository() {
  local url=https://github.com/darthjee/vega

  git init --quiet --bare "$ORIGIN"
  git init --quiet "$WORK"
  git -C "$WORK" symbolic-ref HEAD refs/heads/main
  git -C "$WORK" config user.name Tester
  git -C "$WORK" config user.email tester@example.com
  git -C "$WORK" remote add origin "$ORIGIN"
  git -C "$ORIGIN" symbolic-ref HEAD refs/heads/main

  mkdir -p "$WORK/scripts" "$WORK/frontend" "$WORK/backend" "$WORK/standalone/bin"
  cp -R "$REPO/scripts/release.sh" "$REPO/scripts/release" \
    "$REPO/scripts/bump_version.sh" "$WORK/scripts/"
  chmod +x "$WORK/scripts/release.sh"

  printf '**Current Version:** [1.2.3](%s/releases/tag/1.2.3)\n\n**Next Release:** [1.2.4](%s/compare/1.2.3...main)\n' \
    "$url" "$url" >"$WORK/README.md"
  printf '{\n  "version": "1.2.3"\n}\n' >"$WORK/frontend/package.json"
  printf '{\n  "version": "1.2.3"\n}\n' >"$WORK/backend/package.json"
  printf '#!/usr/bin/env bash\nVEGA_VERSION="1.2.3"\n' >"$WORK/standalone/bin/vega"
  printf '#!/usr/bin/env bash\nVEGA_VERSION="1.2.3"\n' >"$WORK/standalone/install.sh"

  git -C "$WORK" add -A
  git -C "$WORK" commit --quiet -m "initial"
  git -C "$WORK" tag 1.2.3
  git -C "$WORK" push --quiet origin main refs/tags/1.2.3
}

# run_release [args] - runs the fixture release.sh with no confirmation input.
run_release() {
  run "$WORK/scripts/release.sh" "$@" </dev/null
}

# assert_on_branch <branch> - WORK has that branch checked out and is clean.
assert_on_branch() {
  [ "$(git -C "$WORK" symbolic-ref --short HEAD)" = "$1" ]
  [ -z "$(git -C "$WORK" status --porcelain)" ]
}

# assert_no_branch <branch>
assert_no_branch() {
  if git -C "$WORK" show-ref --verify --quiet "refs/heads/$1"; then
    echo "unexpected branch $1" >&2
    return 1
  fi
}

assert_nothing_pushed() {
  [ "$(git -C "$ORIGIN" for-each-ref --format='%(refname)' | tr '\n' ' ')" = \
    "refs/heads/main refs/tags/1.2.3 " ]
}

# assert_logged <exact line>
assert_logged() {
  if ! grep -qxF -- "$1" "$STUB_LOG"; then
    echo "expected stub call: $1" >&2
    echo "--- stub log ---" >&2
    cat "$STUB_LOG" >&2
    return 1
  fi
}

# refute_logged_prefix <prefix> - no STUB_LOG line starts with <prefix>.
refute_logged_prefix() {
  local line
  while IFS= read -r line; do
    case "$line" in
      "$1"*)
        echo "unexpected stub call: $line" >&2
        return 1
        ;;
    esac
  done <"$STUB_LOG"
}

# assert_output_contains <text>
assert_output_contains() {
  case "$output" in
    *"$1"*) ;;
    *)
      echo "expected output to contain: $1" >&2
      echo "--- output ---" >&2
      echo "$output" >&2
      return 1
      ;;
  esac
}
