#!/usr/bin/env bats

# Parsing and precedence of ~/.vega/config, and config.example.

bats_require_minimum_version 1.5.0

load ../helpers/setup

setup() {
  setup_stubs
}

# Loads the config and prints the effective port, bind, variant, runtime and
# stop-timeout. The arguments are the port, bind and variant flags.
effective() {
  bash -c '. "$1" && load_config && printf "%s %s %s %s %s\n" \
    "$(effective_port "$2")" "$(effective_bind "$3")" "$(effective_variant "$4")" \
    "$(effective_runtime)" "$(effective_stop_timeout)"' _ "$VEGA" "$@"
}

@test "without a config file the defaults apply" {
  run --separate-stderr effective "" "" ""

  [ "$status" -eq 0 ]
  [ "$output" = "3000 127.0.0.1 online auto 60" ]
  [ -z "$stderr" ]
}

@test "the config file overrides the defaults" {
  write_config "# a comment" "" "port=4000" " bind = 0.0.0.0 " "variant=offline # trailing" \
    "runtime=sysbox" "stop-timeout=5"

  run --separate-stderr effective "" "" ""

  [ "$status" -eq 0 ]
  [ "$output" = "4000 0.0.0.0 offline sysbox 5" ]
  [ -z "$stderr" ]
}

@test "a flag overrides the config file" {
  write_config "port=4000" "bind=0.0.0.0" "variant=online"

  run effective 5000 192.168.1.10 offline

  [ "$output" = "5000 192.168.1.10 offline auto 60" ]
}

@test "an empty value uses the default and the last line without newline counts" {
  mkdir -p "$HOME/.vega"
  printf 'port=\nstop-timeout=9' >"$HOME/.vega/config"

  run effective "" "" ""

  [ "$output" = "3000 127.0.0.1 online auto 9" ]
}

@test "an unknown key warns and is ignored" {
  write_config "colour=blue" "port=4000"

  run --separate-stderr effective "" "" ""

  [ "$status" -eq 0 ]
  [ "$output" = "4000 127.0.0.1 online auto 60" ]
  [[ "$stderr" == *"config:1: unknown key 'colour'"* ]]
}

@test "a line without = fails naming the file and line" {
  write_config "port=4000" "nonsense"

  run --separate-stderr "$VEGA" down

  [ "$status" -eq 1 ]
  [[ "$stderr" == *"$HOME/.vega/config:2: expected key=value"* ]]
  refute_calls vault
  refute_calls docker
}

@test "a bad value fails naming the file and line" {
  for line in port=0 port=65536 port=80a bind=localhost bind=256.0.0.1 bind=1.2.3 bind=01.2.3.4 \
    variant=both runtime=docker stop-timeout=0 stop-timeout=1s; do
    write_config "$line"

    run --separate-stderr "$VEGA" down

    echo "$line: $stderr"
    [ "$status" -eq 1 ]
    [[ "$stderr" == *"$HOME/.vega/config:1: invalid ${line%%=*} '${line#*=}'"* ]]
  done
  refute_calls vault
}

@test "the config file is never evaluated" {
  write_config 'port=$(touch $HOME/evaluated)'

  run "$VEGA" down

  [ "$status" -eq 1 ]
  [ ! -e "$HOME/evaluated" ]
}

@test "every parsed key is in config.example, with a valid value" {
  keys=$(bash -c '. "$1" && printf "%s\n" "$CONFIG_KEYS"' _ "$VEGA")
  [ -n "$keys" ]

  for key in $keys; do
    echo "$key"
    grep -q "^$key=" "$STANDALONE_DIR/config.example"
  done

  mkdir -p "$HOME/.vega"
  cp "$STANDALONE_DIR/config.example" "$HOME/.vega/config"
  run --separate-stderr effective "" "" ""
  [ "$status" -eq 0 ]
  [ "$output" = "3000 127.0.0.1 online auto 60" ]
  [ -z "$stderr" ]
}
