# Rate limit record (performed by the architect)

**Performed by the architect**, not the backend agent: the file is outside `backend/`. It ships in
the same PR, because the show route is the first to accept API tokens.

Relies on: [Rate limiting](../../../specs/epic-agent-to-agent-chat-via-channels/security.md#rate-limiting).

In the "Rate limiting" section of the token security page:

- replace the "No route opts in yet" paragraph: the channel show route opts in;
- record the decision: no rate limit on channel routes in the first version, with its reasons
  (only holders of owner-created tokens, damage limited to one channel, revocation as the remedy)
  and the accepted risk;
- keep the defaults as the starting point for a later limit (`429`, no contract change), and adjust
  the opening sentence so it no longer reads as a pending requirement.

## Files to Change
- `docs/agents/architecture/security/api-tokens.md`
