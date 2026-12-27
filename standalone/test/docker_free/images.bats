#!/usr/bin/env bats

# Format of the root `images` pin file. Needs no Docker and runs on bash 3.2.

setup() {
  IMAGES_FILE="$BATS_TEST_DIRNAME/../../../images"
}

@test "every images entry is a <key>=<repo>:<tag>@sha256:<64 hex> reference" {
  [ -s "$IMAGES_FILE" ]

  invalid=$(grep -vE '^[a-z]+=[a-z0-9./_-]+:[A-Za-z0-9._-]+@sha256:[0-9a-f]{64}$' "$IMAGES_FILE" || true)
  echo "invalid entries: $invalid"
  [ -z "$invalid" ]
}

@test "no images entry uses the latest tag" {
  latest=$(grep -E ':latest@' "$IMAGES_FILE" || true)
  [ -z "$latest" ]
}

@test "images holds exactly the expected keys" {
  keys=$(cut -d= -f1 "$IMAGES_FILE" | sort | tr '\n' ' ')
  [ "$keys" = "bash bats binfmt buildkit docker mysql tent vault " ]
}
