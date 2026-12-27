# Standalone distribution image, on top of darthjee/vault. Needs BuildKit; built by
# bin/build_standalone.sh with the repository root as the context.
# See docs/agents/specs/standalone-distribution/images.md.
#
# Targets:
#   standalone          online image: the inner images are pulled on first start
#   standalone-offline  adds the inner image tarballs, taken from the `tarballs`
#                       build context (<arch>/{vega,mysql,tent}.tar)

# No build arg has a default: the pins live in the root `images` file, and the
# frontend base version in the root `version` file (`-arm64` suffix when the
# build host is arm64).
ARG VAULT_IMAGE
ARG VITE_BASE_VERSION

#######################
# Frontend build, on the build platform: its output does not depend on the
# target architecture
FROM --platform=$BUILDPLATFORM darthjee/vite_vega-base:${VITE_BASE_VERSION} AS frontend

WORKDIR /home/node/app

COPY --chown=node:node frontend/package.json frontend/yarn.lock ./
RUN yarn install --frozen-lockfile

COPY --chown=node:node frontend/index.html frontend/vite.config.js ./
COPY --chown=node:node frontend/assets ./assets
RUN yarn build

#######################
# Online image
FROM ${VAULT_IMAGE} AS standalone

ARG MYSQL_IMAGE
ARG TENT_IMAGE
ARG VEGA_IMAGE

COPY standalone/vault/ /vault/
COPY proxy/prod_configuration/rules/ /vault/tent/rules/
COPY proxy/extension/loader.php /vault/tent/extension/loader.php
COPY proxy/extension/lib/ /vault/tent/extension/lib/
COPY --from=frontend /home/node/app/dist/ /vault/tent/static/

# The image references the inner compose stack runs
RUN : "${VEGA_IMAGE:?}" "${MYSQL_IMAGE:?}" "${TENT_IMAGE:?}" \
  && printf 'VEGA_IMAGE=%s\nMYSQL_IMAGE=%s\nTENT_IMAGE=%s\n' \
    "$VEGA_IMAGE" "$MYSQL_IMAGE" "$TENT_IMAGE" > /vault/.env

#######################
# Offline image
FROM standalone AS standalone-offline

ARG TARGETARCH

COPY --from=tarballs ${TARGETARCH}/ /vault/images/

# A loaded tarball carries no registry digest, so the references are plain tags
RUN sed -i 's/@sha256:[0-9a-f]*$//' /vault/.env \
  && if grep -q '@' /vault/.env; then echo 'Digest left in /vault/.env' >&2; exit 1; fi

ENV COMPOSE_UP_ARGS="--pull never"
