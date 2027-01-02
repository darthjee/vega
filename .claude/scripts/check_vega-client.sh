#!/usr/bin/env bash
set -euo pipefail
set -x

docker-compose run --rm vega_client_tests yarn install --frozen-lockfile
docker-compose run --rm vega_client_tests yarn lint
docker-compose run --rm vega_client_tests yarn coverage
docker-compose run --rm vega_client_tests node packaging/check_pack.mjs
docker-compose run --rm vega_client_install
