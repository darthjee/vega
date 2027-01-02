# API tokens — Frontend

The page where a user creates, views and revokes [API tokens](../api-tokens.md), personal or of an
organization. It consumes the [API token routes](../../../backend/routes/api-tokens.md) and adds no
authorization of its own. Labels are not editable, and there is no pagination.

## Page and navigation

- `#/api-tokens` and `#/orgs/:orgId/api-tokens`, registered in `ROUTES_CONTEXT` and
  `SECTIONS_CONTEXT`. The code is in `components/resources/apiTokens/` and
  `client/ApiTokensClient.js`.
- An "API tokens" item in the "My account" dropdown points at the active context.
- The page heading names the owner (Personal or the organization; "Organization" until its name
  is loaded).

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## List

- Columns: label, scope, created, last used ("Never" when empty) and a revoke control. The secret,
  the hash and the id are not shown.
- The page has loading, empty (no tokens) and error states.
- Dates are shown as date and time in the browser's locale.
- "Last used" may lag: the list is cached per caller, and using a token does not invalidate it.
- A registered scope shows as `<displayName>: <name>`. An unregistered type shows as `type #id`,
  and a resource missing from the loaded list, or a failing loader, as `<displayName> #<id>`.
- The list does not wait for the loaders: names appear as they arrive. A loader runs once per visit
  for each registered type present, not once per row.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Create and resource selection

- The frontend keeps a registry of resource types (`utils/apiTokens/resourceTypes.js`). Each
  consuming module adds an entry `{ type, displayName, loadResources(context) }`, whose loader
  resolves `[{ id, name }]`. The page receives the registry as an injectable dependency.
- The registered type is `channel` ("Channel"). Its loader resolves the user's channels in the
  personal context and `[]` under an organization, which owns none, so nothing can be submitted
  there. With an empty registry the create form is replaced by a short explanation, and list and
  revoke still work.
- The form offers a type and then a resource, not free text, so users cannot create meaningless
  tokens. Submit stays disabled while resources load, when the loader fails (its error is shown) or
  when it returns none. Changing the type clears the selected resource, and a late answer for the
  previous type is ignored.
- The form appears only for a role allowed to manage tokens, and only once the list has loaded.
- The label is required: non-blank after trimming and at most 255 code points, and it is sent
  trimmed. The backend stays authoritative, including for control characters. Duplicate labels are
  allowed.
- Submit is disabled while the request is pending. The form is cleared after a success and keeps
  its values after a failure.
- The new row is appended with "Never" as last used, without refetching the list.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## One-time secret

- After creation, an inline panel shows the token in a read-only field with a copy button and states
  that it cannot be shown again. It stays until dismissed. If copying fails or the clipboard is
  unavailable, the field can be selected by hand.
- The secret lives only in the page's component state, apart from the token list: never in
  storage, the URL or logs. Leaving the page, switching context or logging out discards it.
- The create form is hidden while the panel is shown, so a second creation cannot overwrite an
  undismissed secret.
- Revoking the token whose secret is on screen also closes the panel.
- A lost secret, or a lost create response, is recovered by revoking the token and creating
  another.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Revocation

- Revoking asks for a native confirmation that names the label and says that anything using the
  token stops working, that requests already in progress may still complete and that it cannot be
  undone. Cancelling sends nothing.
- On success the row disappears. A revoke button is disabled while its own request is pending.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.

## Roles and errors

In an organization, any member sees the list; create and revoke need `admin`, gated with
`ACTIONS.MANAGE_API_TOKENS`. The personal context counts as `owner`. The gate is a convenience: the
backend is the security boundary.

| Answer | Page behavior |
| --- | --- |
| `403` | Shows the permission-denied message; the role is refreshed |
| `404` on load | Shows Not found |
| `404` on revoke | Refetches the list |
| Expired session (`isSessionExpired`) | Stays silent |
| `400` on create | Shows the validation messages near the form |
| `404` on create | Shows Not found |
| Network or other error on create or revoke | Shows the error message; the page stays usable and nothing is retried |

`403` and `404` take over the whole view, as on the todo pages, except for a `404` on revoke.

> Folded from spec `docs/agents/specs/api-tokens/specs.md` by #8.
