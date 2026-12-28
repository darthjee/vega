# Test containers of the standalone distribution's bats suite. The three base
# images are pinned in the root `images` file and passed as build arguments by
# docker-compose (`make standalone-tests`, `make standalone-tests-bash32`).
# Only git and jq, which the release script tests need, are downloaded at build
# time, and nothing is copied from the build context: the repository is mounted
# read-only at /code when the tests run.

ARG BATS_IMAGE
ARG DOCKER_CLI_IMAGE
ARG BASH_IMAGE

FROM ${DOCKER_CLI_IMAGE} AS docker_cli

FROM ${BATS_IMAGE} AS bats

# The whole suite, on the current bash. The Docker CLI and the Compose plugin
# serve `docker compose config`, which needs no daemon.
FROM bats AS test
RUN apk add --no-cache git jq
COPY --from=docker_cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker_cli /usr/local/libexec/docker/cli-plugins/docker-compose /usr/local/libexec/docker/cli-plugins/docker-compose
WORKDIR /code
ENTRYPOINT ["/opt/bats/bin/bats"]
CMD ["-r", "standalone/test"]

# The Docker-free tests on bash 3.2, the version macOS ships.
FROM ${BASH_IMAGE} AS bash32
RUN apk add --no-cache git jq
COPY --from=bats /opt/bats /opt/bats
WORKDIR /code
ENTRYPOINT ["/opt/bats/bin/bats"]
CMD ["standalone/test/docker_free"]
