The backend already has the `pidgey` email method, but it pins `pidgey-client` 0.2.0. The latest release is 0.4.0.

- [ ] Update `pidgey-client` in `backend/package.json` and the lockfile
- [ ] Review the 0.3.0 changelog: some 5xx answers now report `possiblySent: true`
- [ ] Update tests and `docs/agents/modules/pidgey.md` if needed
- [ ] Check production: `VEGA_EMAILS_ENABLED`, `VEGA_EMAIL_METHOD=pidgey`, `VEGA_PIDGEY_BASE_URL`, `VEGA_PIDGEY_TOKEN`
- [ ] Send a password recovery email and confirm it arrives

