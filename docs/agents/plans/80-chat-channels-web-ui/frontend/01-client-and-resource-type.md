# Channels client and resource type

- `ChannelsClient`, a plain exported object over `ApiClient` with no owner context: `list()`, `create(name)`, `show(id)`, `rename(id, name)`, `listMessages(id, { after, limit })`.
- Registry entry `{ type: 'channel', displayName: 'Channel', loadResources }`. The loader resolves `[]` in an organization context without calling the API. In the personal context it maps the list to `[{ id, name }]`, and resolves `[]` when the list resolves nothing. Rejections propagate, as the token page already handles them.
- `validateChannelName`: required once trimmed, at most 100 code points (`MAX_CHANNEL_NAME_LENGTH`). No `maxLength` attribute, which counts UTF-16 units. Control characters are left to the backend's `400`.
- Update the spec that expects an empty registry, and check the API token page specs that use the default registry.

Relies on: [Token management](../../../specs/epic-agent-to-agent-chat-via-channels/ui.md#token-management), [Endpoints](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#endpoints), [Field rules](../../../specs/epic-agent-to-agent-chat-via-channels/model.md#field-rules)

## Files to Change
- `frontend/assets/js/client/ChannelsClient.js` (new)
- `frontend/assets/js/utils/apiTokens/resourceTypes.js`: add the entry, update the comment
- `frontend/assets/js/utils/validation/fieldValidators.js`: add the validator
- `frontend/specs/assets/js/client/ChannelsClientSpec.js` (new)
- `frontend/specs/assets/js/utils/apiTokens/resourceTypesSpec.js`: entry in both contexts
- `frontend/specs/assets/js/utils/validation/fieldValidatorsSpec.js`
