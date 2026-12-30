# Plan: Update tent and tent-test to 2.0.0

Issue: [52-update-tent-and-tent-test-to-2-0-0.md](../issues/52-update-tent-and-tent-test-to-2-0-0.md)

## Overview

Upgrade every Tent runtime and test image pin from 1.5.0 to 2.0.0, then validate proxy middleware compatibility, standalone release inputs, and the production/deployment setup-wizard behavior. The change spans infrastructure pins and CI, proxy extension behavior, and standalone image fixtures.

## Agents involved

- [infra](infra.md)
- [proxy](proxy.md)
- [standalone](standalone.md)

## Shared contracts

- The Tent runtime and test image versions must match the 2.0.0 tag.
- The standalone root `images` entry must use the exact multi-arch digest for `darthjee/tent:2.0.0`; tag-only development and test pins are allowed only where the existing convention already permits them.
- Host-header behavior must remain: no client-sent `X-Forwarded-Host` reaches the backend, and Tent's default handler must receive the original `Host` and rename it safely.
- Production and standalone tests must prove that first-request setup/configuration state does not replace or mask the application.
