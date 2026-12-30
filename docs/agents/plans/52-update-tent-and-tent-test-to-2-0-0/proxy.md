# Proxy Plan: Update Tent and Tent-test to 2.0.0

Main plan: [plan.md](plan.md)

## Shared contracts

- Preserve a trustworthy browser-facing host: client `X-Forwarded-Host` is stripped, `Host` is normalized, and Tent renames it to `X-Forwarded-Host` for backend requests.
- Confirm the existing proxy PHPUnit suite exercises this behavior under Tent 2.0.0.

## Implementation Steps

### Step 1 — Recheck Tent host-header behavior

Run the proxy suite with the 2.0.0 test image and inspect `ForwardedHostMiddleware`, the backend rules, and the Host-header integration tests. Update code or tests only if the upgrade changed behavior or exposed an existing assumption.

### Step 2 — Recheck documentation and CSRF security

Review `docs/agents/architecture/security/csrf.md` and the proxy architecture Host-header section. Correct any statement that is no longer accurate about 2.0.0; do not change the CSRF trust model unless a real Tent behavior change requires it.

## Files to Change

- `proxy/extension/lib/middlewares/ForwardedHostMiddleware.php` — only if 2.0.0 behavior requires a compatibility fix.
- `proxy/extension/tests/**` — add or update compatibility coverage where existing tests do not prove a changed contract.
- `proxy/dev_configuration/rules/backend.php` and `proxy/prod_configuration/rules/backend.php` — only if 2.0.0 middleware/rule wiring changed.
- `docs/agents/architecture/security/csrf.md` — update the Tent-host note if needed.
- `docs/agents/architecture/proxy.md` — update middleware order or header behavior if the upgrade changes it.

## CI Checks

- `docker-compose run --rm proxy_tests`
- `docker-compose run --rm proxy_lint`
- CI: `proxy_extension_tests`, `proxy_lint`

## Notes

- The extension and rule loading order are security-sensitive; run focused Host-header and CSRF tests before broader checks.
