**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Context

Users need a page to create, view and revoke their own or their organization's API tokens. The design is the `ui.md` part of the spec hub, added by #12.

This issue implements part of the spec for #5. The spec hub is the path in this issue's `**Spec hub:**` pointer. The hub is the technical source of truth: where it and this issue disagree on technical detail, the hub wins. Where this issue records a decision the hub does not cover, update the hub in the same PR.

**Implements:** `docs/agents/specs/api-tokens/ui.md` (added by #12)

## What to do

- Implement the token page, its client, routes, menu item, permission action and resource type registry as `ui.md` describes.
- The registry starts empty: no resource type exists yet. List and revoke work right away; creation becomes available when a consuming module registers a type.

Agent: `frontend`.

## Acceptance criteria

- The `Required tests` in `ui.md` pass.
- The frontend documentation is updated.

## Dependencies

Blocked by the UI design (#12) and by the create, list and revoke API (#19). The fold (#8) waits for this issue.

## Decisions

These fill gaps in `ui.md`. Add them to `ui.md` in the same PR.

### Scope boundaries

- Only the frontend changes. No backend, proxy or cache warmer change: the token endpoints are user-scoped and are not warmed.
- No resource type is registered, not even a sample one. The populated form is covered by specs that inject a test registry.
- The frontend documentation update goes in `docs/agents/architecture/frontend.md`: the route, the page, the permission action and how a module registers a resource type. Creating `modules/auth/api-tokens/frontend.md` is left to the fold (#8).

### Resource type registry

- An entry is `{ type, displayName, loadResources(context) }`; the loader resolves `[{ id, name }]`. The page receives the registry as an injectable dependency, so specs can fill it.
- A registered scope shows as `<displayName>: <name>`. If the resource is not in the loaded list, or the loader fails, it shows as `<displayName> #<id>`. An unregistered type shows as `type #id`, as in `ui.md`.
- The list does not wait for the loaders: names appear when they arrive.
- In the create form, while resources load, when the loader fails (show its error) or when it returns none (say so), submit stays disabled.
- Changing the type clears the selected resource, and a late answer for the previous type is ignored.

### Create and the one-time secret

- The create form appears only for a role allowed by the new `can()` action (minimum `admin`), and only once the list has loaded.
- While the secret panel is shown, the create form is hidden, so a second creation cannot overwrite a secret that was not dismissed.
- After creation, the row is appended to the list with "Never" as last used. The raw token is not copied into the list state: it lives only in the panel's state.
- Revoking the token whose secret is on screen also closes the panel.
- The form is cleared after a successful creation and keeps its values after a failure.

### Edge cases and errors

In addition to the table in `ui.md`:

| Answer | Page behavior |
| --- | --- |
| `400` on create (e.g. control characters in the label) | Shows the validation messages near the form |
| `404` on create | Shows Not found |
| Network or other error on create or revoke | Shows the error message; the page stays usable and nothing is retried |

- `403` and `404` take over the whole view, as the todo pages do.
- The control characters rule is not repeated in the frontend: the backend's `400` covers it.
- The label length is counted in code points, not in UTF-16 units.
- A revoke button is disabled while its own request is pending.
- Revoking the last token shows the empty state.
- Logging out already redirects home, which unmounts the page and discards the secret.

### Display

- "Created" and "last used" are shown in the browser's locale (date and time).

### Alternatives considered

- Keeping the create form visible while the secret panel is shown was rejected: a new secret would replace an undismissed one.
- Refetching the list after creation was rejected: appending matches the todo pages and the response has every column.

### Backward compatibility

Purely additive: two routes, one section row, one menu item and one permission action.

### Security and performance

No change to what `ui.md` describes. Loaders run once per visit for each registered type present in the list, not once per row.

### Testing

The `Required tests` in `ui.md`, plus:

- the scope fallbacks (unknown resource and failing loader);
- the create form being hidden while the secret panel is shown;
- the panel closing when its token is revoked;
- `400`, `404` and network errors on create.
