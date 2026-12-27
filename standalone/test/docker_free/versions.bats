#!/usr/bin/env bats

# Versions that must stay equal across files. Needs no Docker and runs on
# bash 3.2.

setup() {
  STANDALONE_DIR="$BATS_TEST_DIRNAME/../.."
}

# The value of a `NAME="value"` line at column 0.
stamped() {
  sed -n "s/^$1=\"\(.*\)\"$/\1/p" "$2"
}

@test "the client and the installer carry the same version" {
  client=$(stamped VEGA_VERSION "$STANDALONE_DIR/bin/vega")
  installer=$(stamped VEGA_VERSION "$STANDALONE_DIR/install.sh")

  [ -n "$client" ]
  [ "$client" = "$installer" ]
}

@test "the installer installs the Vault version pinned in images" {
  pinned=$(sed -n 's/^vault=[^:]*:\([^@]*\)@.*$/\1/p' "$STANDALONE_DIR/../images")

  [ -n "$pinned" ]
  [ "$(stamped VAULT_VERSION "$STANDALONE_DIR/install.sh")" = "$pinned" ]
}
