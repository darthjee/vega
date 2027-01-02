# Service, controller and module

Implement the four routes with a thin controller, and register the module.

Relies on: [Endpoints](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#endpoints), [Controller declaration](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#controller-declaration),
[Responses](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#responses), [Invalidation](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#invalidation),
[Token scope](../../../specs/epic-agent-to-agent-chat-via-channels/authorization.md#token-scope), [Route rules](../../../specs/epic-agent-to-agent-chat-via-channels/authorization.md#route-rules),
[Uniform answers](../../../specs/epic-agent-to-agent-chat-via-channels/authorization.md#uniform-answers).

- Controller: `@Controller()` at the root only, with `@OwnerScoped()`,
  `@CachePolicy(CacheClass.UserScoped)` and `InvalidatesOwner('channels')`.
  - `GET channels.json`, `200`, ordered by id.
  - `POST channels.json`, `201`, `@MinOrgRole(OrgRole.ADMIN)`, `@StrictBody()`.
  - `GET channels/:id.json`, `@AllowApiToken('channel')`, `@CachePolicy(CacheClass.Never)`,
    passing `@CurrentApiToken()?.resourceId` to the service.
  - `PATCH channels/:id.json`, `@MinOrgRole(OrgRole.ADMIN)`, `@StrictBody()`.
- Service: every query filtered with `ownerWhere(owner)`; ids parsed with `parseId()`; on show, a
  token whose `resourceId` differs from the id throws `ownerNotFound()`, as does any miss. Owner
  columns come only from the owner context; create sets `lastSequence: 0`. Logs no name.
- Serializers (allowlist): `{ id, name, createdAt }`; the detail adds `lastSequence`.
- Module: `TypeOrmModule.forFeature([Channel, ChannelMessage])` (so both entities are loaded), no
  import of `auth/`; imported into `AppModule`.
- JSDoc on all public code.

Tests: service and serializer unit specs; register `ChannelController` in `KNOWN_CONTROLLERS` so the
cache class, owner-scoped, minimum role, invalidation and token opt-in coverage specs walk it.

## Files to Change
- `backend/src/channel/channel.module.ts` (new)
- `backend/src/channel/channel.controller.ts` (new)
- `backend/src/channel/channel.service.ts` (new)
- `backend/src/channel/channel-response.ts` (new)
- `backend/src/app.module.ts` (import, and the module list in its JSDoc)
- `backend/tests/channel/channel.service.spec.ts` (new)
- `backend/tests/channel/channel-response.spec.ts` (new)
- `backend/tests/core/support/route-discovery.ts`
