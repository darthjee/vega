#!/usr/bin/env bats

# Every documented backend variable is in the `app` allowlist of the inner stack
# or explicitly excluded. Needs no Docker and runs on bash 3.2.

# Documented variables the standalone backend deliberately never receives.
EXCLUDED_VARIABLES="VEGA_MYSQL_HOST_PORT VEGA_TEST_MYSQL_HOST VEGA_TEST_MYSQL_PORT \
VEGA_TEST_MYSQL_USER VEGA_TEST_MYSQL_PASSWORD VEGA_TEST_MYSQL_NAME VEGA_DEMO_PASSWORD"

setup() {
  DOCUMENT="$BATS_TEST_DIRNAME/../../../docs/agents/environment-variables.md"
  COMPOSE_FILE_PATH="$BATS_TEST_DIRNAME/../../vault/docker-compose.yml"
}

# Variable names of the table in "1. Backend application runtime".
documented_variables() {
  awk -F'|' '
    /^## / { in_section = /^## 1\. Backend application runtime/; next }
    in_section && /^\| *`/ { split($2, parts, "`"); print parts[2] }
  ' "$DOCUMENT"
}

# Variable names listed in the `environment` of the `app` service.
allowed_variables() {
  awk '
    /^[^ ]/ { in_app = 0; next }
    /^  [^ #]/ { in_app = ($0 == "  app:"); in_environment = 0; next }
    in_app && /^    [^ #]/ { in_environment = ($0 == "    environment:"); next }
    in_app && in_environment && /^      - / { sub(/^      - /, ""); sub(/=.*/, ""); print }
  ' "$COMPOSE_FILE_PATH"
}

@test "the parsers find the documented and the allowed variables" {
  documented_variables | grep -qx VEGA_SECRET_KEY
  allowed_variables | grep -qx VEGA_SECRET_KEY
}

@test "every documented backend variable is allowed or explicitly excluded" {
  documented=$(documented_variables)
  [ -n "$documented" ]
  allowed=$(allowed_variables)
  unknown=""

  for variable in $documented; do
    case " $EXCLUDED_VARIABLES " in
      *" $variable "*) continue ;;
    esac
    printf '%s\n' "$allowed" | grep -qx "$variable" || unknown="$unknown $variable"
  done

  echo "neither allowed nor excluded:$unknown"
  [ -z "$unknown" ]
}

@test "no excluded variable is in the allowlist" {
  allowed=$(allowed_variables)
  [ -n "$allowed" ]

  for variable in $EXCLUDED_VARIABLES; do
    run grep -qx "$variable" <<<"$allowed"
    [ "$status" -ne 0 ]
  done
}
