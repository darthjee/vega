#!/usr/bin/env bash
# Smoke test of the standalone image. Needs only docker, openssl and bash 3.2.
# See docs/agents/specs/standalone-distribution/releases.md#smoke-test.
#
# Usage: smoke_test.sh <image> <online|offline> [--static-only]
#
# Optional environment:
#   SMOKE_VERSION      expected version (default: backend/package.json)
#   SMOKE_PRELOAD_DIR  host folder of tarballs mounted at /vault/images
#                      (online boot only)
#
# Exit 0 on success, 1 on a failed check, 2 on a usage error. The boot checks
# run the image with --privileged and remove only what they created.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

BOOT_TIMEOUT=600
BASE_URL="http://127.0.0.1"
SECRET_NAMES='(SECRET|PASSWORD|PASSWD|TOKEN|PRIVATE_KEY|API_KEY|CREDENTIAL)'

IMAGE=""
VARIANT=""
STATIC_ONLY=""
VERSION=""
ENV_FILE_CONTENT=""
NAME=""
CONTAINER_CREATED=""
VOLUME_CREATED=""
NETWORK_CREATED=""

usage() {
  echo "usage: smoke_test.sh <image> <online|offline> [--static-only]" >&2
  exit 2
}

log() {
  echo "smoke: $*"
}

fail() {
  echo "smoke: FAILED: $*" >&2
  exit 1
}

parse_args() {
  if [ "$#" -lt 2 ] || [ "$#" -gt 3 ]; then
    usage
  fi

  IMAGE="$1"
  VARIANT="$2"

  [ -n "$IMAGE" ] || usage

  case "$VARIANT" in
    online | offline) ;;
    *) usage ;;
  esac

  if [ "$#" -eq 3 ]; then
    [ "$3" = "--static-only" ] || usage
    STATIC_ONLY="yes"
  fi
}

load_version() {
  VERSION="${SMOKE_VERSION:-}"

  if [ -z "$VERSION" ]; then
    VERSION="$(sed -n 's/^[[:space:]]*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' \
      "$ROOT_DIR/backend/package.json" | sed -n '1p')"
  fi

  [ -n "$VERSION" ] || fail "no version found"
}

# ── Static checks ─────────────────────────────────────────────────────────────

# Prints the reference pinned in `images` for a key.
pin() {
  local value

  value="$(sed -n "s/^$1=//p" "$ROOT_DIR/images")"
  [ -n "$value" ] || fail "no '$1' entry in the images file"
  echo "$value"
}

# Prints the value of a variable of /vault/.env.
env_value() {
  sed -n "s/^$1=//p" <<< "$ENV_FILE_CONTENT"
}

check_env_reference() {
  local name="$1"
  local expected="$2"
  local actual

  actual="$(env_value "$name")"
  [ "$actual" = "$expected" ] || fail "/vault/.env $name is '$actual', expected '$expected'"
}

check_env_file() {
  local names
  local mysql
  local tent
  local vega

  ENV_FILE_CONTENT="$(docker run --rm --network none --entrypoint cat "$IMAGE" /vault/.env)" ||
    fail "cannot read /vault/.env"

  names="$(grep -vE '^[[:space:]]*(#|$)' <<< "$ENV_FILE_CONTENT" |
    sed 's/=.*//' | LC_ALL=C sort | tr '\n' ' ')"
  [ "$names" = "MYSQL_IMAGE TENT_IMAGE VEGA_IMAGE " ] ||
    fail "/vault/.env must hold exactly the three image variables, got: $names"

  mysql="$(pin mysql)"
  tent="$(pin tent)"

  if [ "$VARIANT" = "offline" ]; then
    check_env_reference MYSQL_IMAGE "${mysql%%@*}"
    check_env_reference TENT_IMAGE "${tent%%@*}"
    check_env_reference VEGA_IMAGE "darthjee/vega:$VERSION"
    return 0
  fi

  check_env_reference MYSQL_IMAGE "$mysql"
  check_env_reference TENT_IMAGE "$tent"

  vega="$(env_value VEGA_IMAGE)"
  if [ "$vega" != "darthjee/vega:$VERSION" ]; then
    [ "${vega%%@*}" = "darthjee/vega:$VERSION" ] &&
      grep -qE '^sha256:[0-9a-f]{64}$' <<< "${vega#*@}" ||
      fail "/vault/.env VEGA_IMAGE is '$vega', expected darthjee/vega:$VERSION (digest optional)"
  fi
}

check_env_files() {
  local found

  found="$(docker run --rm --network none --entrypoint find "$IMAGE" \
    /vault -name '.env*' -o -name '*.env')" || fail "cannot list /vault"

  [ "$found" = "/vault/.env" ] || fail "unexpected env files under /vault: $(tr '\n' ' ' <<< "$found")"
}

# Fails when the image Env or history carries a secret. Only the variable names
# are printed, never a value.
check_secrets() {
  local image="$1"
  local environment
  local history
  local found

  environment="$(docker image inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$image")" ||
    fail "cannot inspect $image"
  found="$(grep -iE "^[A-Z0-9_]*${SECRET_NAMES}[A-Z0-9_]*=." <<< "$environment" |
    sed 's/=.*//' | tr '\n' ' ' || true)"
  [ -z "$found" ] || fail "secret in the Env of $image: $found"

  history="$(docker history --no-trunc --format '{{.CreatedBy}}' "$image")" ||
    fail "cannot read the history of $image"
  found="$(grep -oE "[A-Z0-9_]*${SECRET_NAMES}[A-Z0-9_]*=[\"']?[^[:space:]\"'\$]" <<< "$history" |
    sed 's/=.*//' | LC_ALL=C sort -u | tr '\n' ' ' || true)"
  [ -z "$found" ] || fail "secret in the history of $image: $found"

  if grep -qE 'BEGIN [A-Z ]*PRIVATE KEY' <<< "$environment
$history"; then
    fail "private key in the Env or history of $image"
  fi
}

check_compose_up_args() {
  local environment

  environment="$(docker image inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$IMAGE")"
  grep -qE '^COMPOSE_UP_ARGS=(.* )?--pull never( .*)?$' <<< "$environment" ||
    fail "the offline image must set COMPOSE_UP_ARGS with --pull never"
}

static_checks() {
  local app_image="darthjee/vega:$VERSION"

  log "static checks of $IMAGE ($VARIANT)"

  docker image inspect "$IMAGE" > /dev/null || fail "image $IMAGE not found"

  check_env_file
  check_env_files
  check_secrets "$IMAGE"

  if docker image inspect "$app_image" > /dev/null 2>&1; then
    check_secrets "$app_image"
  else
    log "$app_image is not present locally, its secrets check is skipped"
  fi

  if [ "$VARIANT" = "offline" ]; then
    check_compose_up_args
  fi
}

# ── Boot checks ───────────────────────────────────────────────────────────────

# Container logs, with the generated secrets hidden.
print_logs() {
  echo "smoke: last logs of $NAME:" >&2
  docker logs --tail 200 "$NAME" 2>&1 |
    sed -e "s/$VEGA_SECRET_KEY/[redacted]/g" \
      -e "s/$VEGA_MYSQL_PASSWORD/[redacted]/g" \
      -e "s/$VEGA_MYSQL_ROOT_PASSWORD/[redacted]/g" >&2 || true
}

cleanup() {
  local status=$?

  trap - EXIT INT TERM
  set +e

  if [ -n "$CONTAINER_CREATED" ]; then
    [ "$status" -eq 0 ] || print_logs
    docker rm -f -v "$NAME" > /dev/null 2>&1
  fi
  [ -z "$VOLUME_CREATED" ] || docker volume rm "$NAME" > /dev/null 2>&1
  [ -z "$NETWORK_CREATED" ] || docker network rm "$NAME" > /dev/null 2>&1

  exit "$status"
}

# Creates the uniquely named network and volume, and the secrets of the run.
prepare_boot() {
  NAME="vega-smoke-$$-$(openssl rand -hex 4)"

  export VEGA_SECRET_KEY VEGA_MYSQL_PASSWORD VEGA_MYSQL_ROOT_PASSWORD
  export VEGA_COOKIE_SECURE="loopback"
  export FRONTEND_BASE_URL="$BASE_URL"
  VEGA_SECRET_KEY="$(openssl rand -hex 32)"
  VEGA_MYSQL_PASSWORD="$(openssl rand -hex 24)"
  VEGA_MYSQL_ROOT_PASSWORD="$(openssl rand -hex 24)"

  trap cleanup EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM

  if [ "$VARIANT" = "offline" ]; then
    docker network create --internal "$NAME" > /dev/null
  else
    docker network create "$NAME" > /dev/null
  fi
  NETWORK_CREATED="yes"

  docker volume create "$NAME" > /dev/null
  VOLUME_CREATED="yes"
}

run_container() {
  local preload=()
  local directory

  if [ "$VARIANT" = "online" ] && [ -n "${SMOKE_PRELOAD_DIR:-}" ]; then
    directory="$(cd "$SMOKE_PRELOAD_DIR" && pwd)" || fail "SMOKE_PRELOAD_DIR is not a folder"
    preload=(-v "$directory:/vault/images:ro")
  fi

  CONTAINER_CREATED="yes"
  # Variables are passed by name, so no secret shows in the process list.
  docker run -d --privileged --name "$NAME" --network "$NAME" \
    -v "$NAME:/var/lib/docker" \
    -e VEGA_SECRET_KEY \
    -e VEGA_MYSQL_PASSWORD \
    -e VEGA_MYSQL_ROOT_PASSWORD \
    -e VEGA_COOKIE_SECURE \
    -e FRONTEND_BASE_URL \
    ${preload[@]+"${preload[@]}"} \
    "$IMAGE" > /dev/null
}

# Requests through Tent, from inside the container. Prints the response headers
# and body.
request() {
  docker exec "$NAME" wget -S -q -T 30 -O - "$@" 2>&1
}

wait_for_health() {
  local deadline=$((SECONDS + BOOT_TIMEOUT))
  local body

  log "waiting for $BASE_URL/health.json"

  while true; do
    [ "$(docker inspect --format '{{.State.Running}}' "$NAME")" = "true" ] ||
      fail "the container stopped"

    if body="$(docker exec "$NAME" wget -q -T 10 -O - "$BASE_URL/health.json" 2> /dev/null)"; then
      break
    fi

    [ "$SECONDS" -lt "$deadline" ] || fail "no health answer after $BOOT_TIMEOUT seconds"
    sleep 3
  done

  grep -qF '"app":"vega"' <<< "$body" || fail "health body without \"app\":\"vega\": $body"
  grep -qF "\"version\":\"$VERSION\"" <<< "$body" || fail "health body without version $VERSION: $body"
}

check_frontend() {
  local body

  body="$(docker exec "$NAME" wget -q -T 30 -O - "$BASE_URL/")" || fail "GET / failed"
  grep -qF 'id="root"' <<< "$body" || fail "GET / did not serve the frontend"
}

# post_session <path> <json>: the answer must set an access_token cookie
# without Secure. The cookie is never printed.
post_session() {
  local path="$1"
  local response
  local cookie

  response="$(request \
    --header 'Content-Type: application/json' \
    --header "Origin: $BASE_URL" \
    --post-data "$2" \
    "$BASE_URL$path")" ||
    fail "POST $path failed: $(grep -E 'HTTP/|wget:' <<< "$response" | tr '\n' ' ')"

  cookie="$(grep -iE '^[[:space:]]*set-cookie:[[:space:]]*access_token=' <<< "$response" | tr -d '\r' || true)"
  [ -n "$cookie" ] || fail "POST $path set no access_token cookie"

  if grep -qiE ';[[:space:]]*secure[[:space:]]*(;|$)' <<< "$cookie"; then
    fail "POST $path set a Secure cookie on a loopback host"
  fi
}

user_count() {
  # The single quotes keep the password expansion inside the mysql container.
  # shellcheck disable=SC2016
  docker exec "$NAME" docker compose exec -T mysql sh -c \
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot -N -B -e "SELECT COUNT(*) FROM auth_users" vega'
}

check_offline_isolation() {
  local routes
  local variable
  local reference

  routes="$(docker exec "$NAME" ip route)" || fail "cannot read the routes"
  if grep -qE '^default' <<< "$routes"; then
    fail "the offline container has a default route"
  fi

  if docker exec "$NAME" wget -q -T 5 -O /dev/null http://1.1.1.1 > /dev/null 2>&1; then
    fail "the offline container reached an outside host"
  fi

  for variable in VEGA_IMAGE MYSQL_IMAGE TENT_IMAGE; do
    reference="$(env_value "$variable")"
    docker exec "$NAME" docker image inspect "$reference" > /dev/null 2>&1 ||
      fail "the inner daemon has no image $reference"
  done
}

boot_checks() {
  local username
  local password
  local login
  local count

  prepare_boot
  username="smoke$(openssl rand -hex 4)"
  password="$(openssl rand -hex 16)"
  login="{\"username\":\"$username\",\"password\":\"$password\"}"

  log "starting $IMAGE as $NAME"
  run_container
  wait_for_health

  if [ "$VARIANT" = "offline" ]; then
    log "checking the network isolation"
    check_offline_isolation
  fi

  log "checking the frontend, registration and login"
  check_frontend

  count="$(user_count)" || fail "cannot count the users"
  [ "$count" = "0" ] || fail "expected no user before registration, found $count"

  post_session /auth/register.json \
    "{\"username\":\"$username\",\"email\":\"$username@example.com\",\"password\":\"$password\"}"
  post_session /auth/login.json "$login"

  log "restarting on the same volume"
  docker stop -t 60 "$NAME" > /dev/null
  docker rm "$NAME" > /dev/null
  CONTAINER_CREATED=""

  run_container
  wait_for_health
  post_session /auth/login.json "$login"
}

main() {
  parse_args "$@"
  load_version
  static_checks

  if [ -z "$STATIC_ONLY" ]; then
    boot_checks
  fi

  log "OK: $IMAGE ($VARIANT)"
}

main "$@"
