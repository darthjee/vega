# Add the standalone Dockerfile
`dockerfiles/standalone/Dockerfile`, needing BuildKit.

- Build args without defaults: `VAULT_IMAGE`, `MYSQL_IMAGE`, `TENT_IMAGE` (from the root `images`
  file), `VEGA_IMAGE`, and `VITE_BASE_VERSION` (from the root `version` file, `-arm64` suffix when
  the **build host** is arm64).
- Frontend stage: `FROM --platform=$BUILDPLATFORM darthjee/vite_vega-base:${VITE_BASE_VERSION}`,
  `yarn install --frozen-lockfile`, `yarn build`.
- `standalone` target `FROM ${VAULT_IMAGE}`: copy the files in the `/vault` layout and write
  `/vault/.env`.
- `standalone-offline` target `FROM standalone`: `ARG TARGETARCH`,
  `COPY --from=tarballs ${TARGETARCH}/ /vault/images/`, strip `@sha256:...` from `/vault/.env`,
  fail if any is left, `ENV COMPOSE_UP_ARGS="--pull never"`.
- Check that building `standalone` works without the `tarballs` context.
- Ignore file as an allowlist: `*`, then `!standalone/vault`, `!proxy/prod_configuration/rules`,
  `!proxy/extension/loader.php`, `!proxy/extension/lib`, `!frontend/package.json`,
  `!frontend/yarn.lock`, `!frontend/index.html`, `!frontend/vite.config.js`, `!frontend/assets`,
  then `**/.env*` and `**/node_modules`.

Relies on: [images.md#build](../../../specs/standalone-distribution/images.md#build), [inner-stack.md#proxy-configuration](../../../specs/standalone-distribution/inner-stack.md#proxy-configuration)

## Files to Change
- `dockerfiles/standalone/Dockerfile` — new
- `dockerfiles/standalone/Dockerfile.dockerignore` — new
