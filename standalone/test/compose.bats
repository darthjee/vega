#!/usr/bin/env bats

# Checks the inner compose stack through `docker compose config`, which needs no
# Docker daemon. Compose runs with a cleared environment and no .env file.

bats_require_minimum_version 1.5.0

setup() {
  COMPOSE_FILE_PATH="$BATS_TEST_DIRNAME/../vault/docker-compose.yml"
  REQUIRED_VARIABLES="MYSQL_IMAGE VEGA_IMAGE TENT_IMAGE VEGA_SECRET_KEY \
VEGA_MYSQL_PASSWORD VEGA_MYSQL_ROOT_PASSWORD"
  BASE_ENVIRONMENT=(
    MYSQL_IMAGE=example/mysql:1
    VEGA_IMAGE=example/vega:1
    TENT_IMAGE=example/tent:1
    VEGA_SECRET_KEY=dummy-secret-key
    VEGA_MYSQL_PASSWORD=dummy-password
    VEGA_MYSQL_ROOT_PASSWORD=dummy-root-password
  )
}

# Runs `docker compose config` with only the given NAME=value pairs.
compose_config() {
  env -i PATH="$PATH" HOME="$BATS_TEST_TMPDIR" "$@" \
    docker compose --env-file /dev/null -f "$COMPOSE_FILE_PATH" config
}

# Prints the block of one service from the rendered configuration in $output.
service_block() {
  printf '%s\n' "$output" | awk -v name="$1" '
    /^[^ ]/ { in_services = ($0 == "services:"); in_service = 0; next }
    in_services && /^  [^ ]/ { in_service = ($0 == "  " name ":"); next }
    in_service { print }
  '
}

# Prints the `environment` entries of one service as `NAME: value` lines.
service_environment() {
  service_block "$1" | awk '
    /^    [^ ]/ { in_environment = ($0 == "    environment:"); next }
    in_environment { sub(/^      /, ""); print }
  '
}

assert_line_in() {
  printf '%s\n' "$1" | grep -qxF -- "$2" || {
    echo "missing line: $2"
    return 1
  }
}

@test "renders exactly the mysql, app and tent services" {
  run compose_config "${BASE_ENVIRONMENT[@]}"
  [ "$status" -eq 0 ]

  services=$(printf '%s\n' "$output" | awk '
    /^[^ ]/ { in_services = ($0 == "services:"); next }
    in_services && /^  [^ ]/ { print $1 }
  ' | sort | tr '\n' ' ')
  [ "$services" = "app: mysql: tent: " ]
}

@test "app receives the fixed literals, even if the environment says otherwise" {
  run compose_config "${BASE_ENVIRONMENT[@]}" \
    NODE_ENV=development STAGE=dev PORT=1 VEGA_MYSQL_HOST=other VEGA_MYSQL_PORT=1 \
    VEGA_MYSQL_NAME=other VEGA_MYSQL_USER=other VEGA_USER_APPROVAL_REQUIRED=true
  [ "$status" -eq 0 ]
  app=$(service_environment app)

  assert_line_in "$app" 'NODE_ENV: production'
  assert_line_in "$app" 'STAGE: production'
  assert_line_in "$app" 'PORT: "8080"'
  assert_line_in "$app" 'VEGA_MYSQL_HOST: mysql'
  assert_line_in "$app" 'VEGA_MYSQL_PORT: "3306"'
  assert_line_in "$app" 'VEGA_MYSQL_NAME: vega'
  assert_line_in "$app" 'VEGA_MYSQL_USER: vega'
  assert_line_in "$app" 'VEGA_USER_APPROVAL_REQUIRED: "false"'
}

@test "mysql receives its database, user and passwords" {
  run compose_config "${BASE_ENVIRONMENT[@]}"
  [ "$status" -eq 0 ]
  mysql=$(service_environment mysql)

  assert_line_in "$mysql" 'MYSQL_DATABASE: vega'
  assert_line_in "$mysql" 'MYSQL_USER: vega'
  assert_line_in "$mysql" 'MYSQL_PASSWORD: dummy-password'
  assert_line_in "$mysql" 'MYSQL_ROOT_PASSWORD: dummy-root-password'
}

@test "fails when a required variable is missing or empty" {
  for required in $REQUIRED_VARIABLES; do
    missing=()
    empty=()
    for entry in "${BASE_ENVIRONMENT[@]}"; do
      if [ "${entry%%=*}" = "$required" ]; then
        empty+=("$required=")
      else
        missing+=("$entry")
        empty+=("$entry")
      fi
    done

    run compose_config "${missing[@]}"
    [ "$status" -ne 0 ]
    [[ "$output" == *"$required"* ]]

    run compose_config "${empty[@]}"
    [ "$status" -ne 0 ]
    [[ "$output" == *"$required"* ]]
  done
}

@test "an unlisted variable does not reach app" {
  run compose_config "${BASE_ENVIRONMENT[@]}" \
    UNLISTED_VARIABLE=leaked-value NODE_OPTIONS=leaked-value \
    VEGA_DEMO_PASSWORD=leaked-value VEGA_UNKNOWN=leaked-value
  [ "$status" -eq 0 ]
  app=$(service_environment app)

  [[ "$app" != *leaked-value* ]]
  [[ "$app" != *UNLISTED_VARIABLE* ]]
  [[ "$app" != *NODE_OPTIONS* ]]
  [[ "$app" != *VEGA_DEMO_PASSWORD* ]]
  [[ "$app" != *VEGA_UNKNOWN* ]]
  [[ "$app" != *VEGA_MYSQL_ROOT_PASSWORD* ]]
  [[ "$(service_block app)" != *env_file* ]]
}

@test "an optional variable reaches app only when set" {
  run compose_config "${BASE_ENVIRONMENT[@]}"
  [ "$status" -eq 0 ]
  assert_line_in "$(service_environment app)" 'VEGA_LOG_LEVEL: null'

  run compose_config "${BASE_ENVIRONMENT[@]}" VEGA_LOG_LEVEL=debug
  [ "$status" -eq 0 ]
  assert_line_in "$(service_environment app)" 'VEGA_LOG_LEVEL: debug'
}

@test "only tent publishes a port" {
  run compose_config "${BASE_ENVIRONMENT[@]}"
  [ "$status" -eq 0 ]

  tent=$(service_block tent)
  assert_line_in "$tent" '        target: 80'
  assert_line_in "$tent" '        published: "80"'
  [ "$(printf '%s\n' "$tent" | grep -c 'target: 80$')" -eq 1 ]

  for service in mysql app; do
    block=$(service_block "$service")
    [ -n "$block" ]
    [[ "$block" != *"ports:"* ]]
    [[ "$block" != *"network_mode:"* ]]
  done
}

@test "no service mounts a Docker socket" {
  run compose_config "${BASE_ENVIRONMENT[@]}"
  [ "$status" -eq 0 ]
  [[ "$output" != *docker.sock* ]]
}

@test "every service restarts unless stopped and limits its logs" {
  run compose_config "${BASE_ENVIRONMENT[@]}"
  [ "$status" -eq 0 ]

  for service in mysql app tent; do
    block=$(service_block "$service")
    assert_line_in "$block" '    restart: unless-stopped'
    assert_line_in "$block" '      driver: json-file'
    assert_line_in "$block" '        max-size: 10m'
    assert_line_in "$block" '        max-file: "5"'
  done
}
