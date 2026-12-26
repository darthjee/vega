# Update the docs
In `proxy.md`, add the middleware to the extension class list and to the middleware order table (first row, renumbering the rest), and fix the count of prepended extensions.

In `csrf.md`, correct the paragraph saying `default_proxy` forwards every header unchanged: `Origin` and `Sec-Fetch-Site` arrive intact, but `Host` is replaced by the upstream and the client's value moves to `X-Forwarded-Host`. So `OriginGuard`'s "host equals `Host`" fallback does not match behind Tent, and browsers without `Sec-Fetch-Site` depend on the trusted origins. Say the same in the decision table if it implies otherwise. Keep the rule that proxy changes on `*.json` must not strip `Origin` or `Sec-Fetch-Site`.

Permanent docs must not cite the issue or PR.

## Files to Change
- `docs/agents/architecture/proxy.md` — new middleware and order.
- `docs/agents/architecture/security/csrf.md` — correct the `Host` statement.
