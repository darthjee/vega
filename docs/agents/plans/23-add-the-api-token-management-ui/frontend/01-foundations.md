# Client, permission, registry and validation

- `ApiTokensClient` (plain object, like `TodoClient`): `list(context)`, `create(context, fields)`,
  `revoke(context, id)`.
- Add `ACTIONS.MANAGE_API_TOKENS` with minimum role `admin`.
- Add the empty resource type registry.
- Add a label validator: non-blank after trimming, at most 255 code points (`[...trimmed].length`).
  Do not check control characters; the backend's `400` covers them.

Relies on: [ui.md](../../../specs/api-tokens/ui.md#create-and-resource-selection),
[api.md](../../../specs/api-tokens/api.md#paths-and-roles)

## Files to Change
- `frontend/assets/js/client/ApiTokensClient.js` — new
- `frontend/assets/js/utils/permissions/orgPermissions.js` — new action
- `frontend/assets/js/utils/apiTokens/resourceTypes.js` — new
- `frontend/assets/js/utils/validation/fieldValidators.js` — label validator
- matching specs under `frontend/specs/`
