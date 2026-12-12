#!/usr/bin/env bash
set -euo pipefail
set -x

docker-compose run --rm vega_fe yarn coverage
docker-compose run --rm vega_fe yarn lint
