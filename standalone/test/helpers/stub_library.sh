# Shared by the stubs. A call is logged to $STUB_LOG_DIR/<name>.log as a marker
# line followed by one line per argument.

stub_log() {
  local name="$1" argument
  shift

  {
    printf -- '--- call\n'
    for argument in "$@"; do
      printf '%s\n' "$argument"
    done
  } >>"$STUB_LOG_DIR/$name.log"
}

stub_call_count() {
  grep -c -x -- '--- call' "$STUB_LOG_DIR/$1.log"
}
