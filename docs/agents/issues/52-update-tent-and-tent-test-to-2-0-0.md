# Issue: Update tent and tent-test to 2.0.0

## Description

Upgrade the `darthjee/tent` runtime and `darthjee/tent-test` test images from 1.5.0 to 2.0.0 across development, proxy tests, CircleCI, standalone distribution, release tooling, and image pinning.

The upgrade must keep the existing proxy behavior working, including Host-header forwarding and CSRF protection. Tent 2.0.0 may create `proxy/dev_configuration/.configured` on the first request, so that runtime marker must be ignored by Git.

## Problem

The repository is still pinned to Tent 1.5.0 in multiple independent locations. A partial upgrade could leave development, tests, production deployment, or the standalone distribution on mixed Tent versions. Tent 2.0.0 also introduces at least one workspace marker that should not be committed.

The upgrade may affect behavior relied on by the proxy extension and backend CSRF handling, especially the browser-facing host represented by `X-Forwarded-Host`. Compatibility must therefore be verified rather than treating this as a version-only change.

## Expected Behavior

- Both `darthjee/tent` and `darthjee/tent-test` are updated from 1.5.0 to 2.0.0 wherever they are pinned.
- Development, proxy test, CI, release/deployment, standalone, and image-reference locations use consistent Tent 2.0.0 pins.
- `proxy/dev_configuration/.configured` is listed in `.gitignore`.
- The CSRF documentation remains accurate about `X-Forwarded-Host`, or is corrected if Tent 2.0.0 changes the host-header behavior.
- Existing proxy tests and proxy lint pass under the 2.0.0 test image.
- After deployment, production serves the application normally and does not display the new Tent setup wizard.

## Solution

1. Search for all Tent runtime and test image pins and update the main Compose, CircleCI, standalone, `images`, and related test fixtures consistently.
2. Add the Tent 2.0.0 runtime marker `proxy/dev_configuration/.configured` to `.gitignore`.
3. Recheck the proxy extension and CSRF documentation for `Host`/`X-Forwarded-Host` handling; update tests or documentation only if the upgrade exposes an actual compatibility change.
4. Run the proxy PHPUnit suite and PHPCS lint through Docker Compose.
5. Run the relevant standalone and integration checks where available.
6. After deployment, verify the production homepage/API proxy behavior and confirm the Tent setup wizard is not shown.

## Benefits

- Development, CI, deployment, and standalone environments all run the supported Tent 2.0.0 line.
- Host-header and CSRF behavior remains validated during the upgrade.
- Generated setup state is kept out of version control.
- Production and standalone releases receive the same Tent runtime upgrade with explicit smoke-check coverage.
