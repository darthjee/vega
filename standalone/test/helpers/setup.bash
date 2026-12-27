# Test setup of the client and installer tests: stubbed commands first on PATH
# and a temporary HOME. Everything is written under $BATS_TEST_TMPDIR.

setup_stubs() {
  STANDALONE_DIR="$(cd "$BATS_TEST_DIRNAME/../.." && pwd)"
  VEGA="$STANDALONE_DIR/bin/vega"

  export HOME="$BATS_TEST_TMPDIR/home"
  export STUB_BIN_DIR="$BATS_TEST_TMPDIR/stubs"
  export STUB_LOG_DIR="$BATS_TEST_TMPDIR/logs"
  export STUB_LIBRARY="$STANDALONE_DIR/test/helpers/stub_library.sh"

  mkdir -p "$HOME" "$STUB_BIN_DIR" "$STUB_LOG_DIR"
  cp "$STANDALONE_DIR"/test/stubs/* "$STUB_BIN_DIR/"
  export PATH="$STUB_BIN_DIR:$PATH"
}

# The client version, read from the script.
client_version() {
  sed -n 's/^VEGA_VERSION="\(.*\)"$/\1/p' "$VEGA"
}

# The logged calls of one stub, one marker or argument per line.
stub_calls() {
  [ ! -f "$STUB_LOG_DIR/$1.log" ] || cat "$STUB_LOG_DIR/$1.log"
}

# Fails unless the calls of the stub are exactly the given lines.
assert_calls() {
  local name="$1" expected actual
  shift

  expected="$(printf '%s\n' "$@")"
  actual="$(stub_calls "$name")"
  [ "$actual" = "$expected" ] || {
    printf 'expected calls of %s:\n%s\nactual:\n%s\n' "$name" "$expected" "$actual"
    return 1
  }
}

refute_calls() {
  local actual
  actual="$(stub_calls "$1")"
  [ -z "$actual" ] || {
    printf 'unexpected calls of %s:\n%s\n' "$1" "$actual"
    return 1
  }
}
