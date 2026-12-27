# Plan: Check the Host header the backend receives for the OriginGuard comparison

Issue: [35-check-the-host-header-the-backend-receives-for-the-originguard-comparison.md](../../issues/35-check-the-host-header-the-backend-receives-for-the-originguard-comparison.md)

## Overview
`OriginGuard` will compare the `Origin` host with the browser-facing host (`X-Forwarded-Host`, or `Host` when absent), because Tent rewrites `Host`.

See [backend.md](backend.md) for the full plan.
