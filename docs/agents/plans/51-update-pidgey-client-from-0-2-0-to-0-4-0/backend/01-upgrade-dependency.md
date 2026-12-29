# Upgrade the Dependency

Update the Pidgey package pin and lockfile to `pidgey-client` 0.4.0 while preserving its exact-version policy. Use the backend test container for Yarn work instead of invoking Yarn on the host.

## Files to Change

- `backend/package.json` — pin `pidgey-client` to exactly `0.4.0`.
- `backend/yarn.lock` — resolve `pidgey-client@0.4.0` to the npm 0.4.0 tarball, shasum, and integrity metadata.
