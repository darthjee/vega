# Validate Deployment and Documentation

Update Pidgey module documentation for the exact 0.4.0 dependency and the 0.3.0+ 5xx ambiguity behavior. Review release configuration without changing existing environment names, then perform a controlled password-recovery send when production Pidgey credentials are available.

## Files to Change

- `docs/agents/modules/pidgey.md` — replace the 0.2.0 dependency reference and document that ambiguous 5xx answers may indicate the email was possibly sent.
- `backend/package.json`, `backend/yarn.lock`, Pidgey tests — verify no unrelated dependency or implementation changes remain.

## Deployment Validation

- Set `VEGA_EMAILS_ENABLED=true`.
- Set `VEGA_EMAIL_METHOD=pidgey`.
- Configure `VEGA_PIDGEY_BASE_URL` as the required HTTPS Pidgey service URL.
- Configure `VEGA_PIDGEY_TOKEN` through the deployment secret mechanism.
- Confirm a password-recovery email to a controlled account arrives and no duplicate is caused by a blind retry of a `possiblySent: true` response.
