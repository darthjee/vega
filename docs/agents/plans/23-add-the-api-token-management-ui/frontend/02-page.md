# Token page

Page, controllers and helpers under `components/resources/apiTokens/pages/`. The page receives the
registry as an injectable prop, defaulting to the real one.

**List.** Heading names the owner (Personal or the organization name from the owner context).
Columns: label, scope, created, last used ("Never"), revoke. Loading, empty and load-error states.
Dates use `toLocaleString()`. Never show the id, except inside the `#id` scope fallback.

**Scope names.** `<displayName>: <name>`; `<displayName> #<id>` when the resource is unknown or the
loader fails; `type #id` when unregistered. Call each loader once per visit per registered type
present in the list; the list does not wait for it.

**Create form.** Only when `useCan(MANAGE_API_TOKENS)` and the list has loaded, and hidden while the
secret panel is shown. An empty registry shows a short explanation instead. Submit is disabled while
pending, while resources load, when the loader fails (show its error) or returns none (say so).
Changing the type clears the resource; ignore a late answer for the previous type. Send `resourceId`
as a number. Clear the form on success, keep it on failure.

**Secret.** Read-only field, copy button, "cannot be shown again" text, dismiss. A missing or
failing clipboard leaves the field selectable. The token lives only in the panel's state: append the
row (without `token`, `lastUsedAt: null`) to the list.

**Revoke.** Native confirmation naming the label, saying anything using the token stops working,
in-progress requests may still complete and it cannot be undone. Disable that row's button while
pending. On success remove the row, and close the secret panel if it is that token's.

**Errors.** `403` → `PermissionDenied` view (the role refresh is already triggered by `ApiClient`).
`404` on load or create → `NotFound`. `404` on revoke → refetch the list. `400` on create → validation
messages near the form. Other errors → message, page stays usable, no retry. Session expired →
silent. Ignore late load answers after unmount.

Relies on: [ui.md](../../../specs/api-tokens/ui.md)

## Files to Change
- `frontend/assets/js/components/resources/apiTokens/pages/ApiTokens.jsx` — new page
- `.../apiTokens/pages/controllers/` — loading, create/revoke, scope names, error dispatch
- `.../apiTokens/pages/helpers/` — list, create form, secret panel
- matching specs under `frontend/specs/`, each owner-dependent case in both contexts
