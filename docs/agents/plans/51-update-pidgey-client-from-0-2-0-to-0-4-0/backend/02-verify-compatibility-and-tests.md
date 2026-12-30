# Verify Compatibility and Tests

Confirm that `PidgeyClient`, `PidgeyError`, and `VERSION` remain compatible with the existing Pidgey module. Update the Jest smoke assertion to 0.4.0 and add or preserve explicit unit coverage that a 500 or other ambiguous 5xx response preserves `possiblySent: true` in the redacted failure message.

## Files to Change

- `backend/tests/pidgey/pidgey-client.spec.ts` — assert the installed package `VERSION` is `0.4.0` and ESM loading remains valid.
- `backend/tests/pidgey/pidgey-email.method.spec.ts` — cover ambiguous 5xx/500 `PidgeyError` mapping and its existing redaction contract.
- `backend/src/pidgey/` — change only if the 0.4.0 API or error shape requires it; preserve HTTPS, idempotency, and failure redaction if touched.
