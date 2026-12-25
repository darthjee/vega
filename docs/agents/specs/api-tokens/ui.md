# Token management UI

The page where a user creates, views and revokes API tokens. It consumes the
[create / list / revoke API](api.md) and adds no authorization of its own.

In scope: list, create, one-time display of the secret and revoke, for personal and organization
tokens. Out of scope: editing a label, rotation, expiry, an admin view of other owners' tokens and
pagination.

## Page and navigation

- A context-aware route, `#/api-tokens` and `#/orgs/:orgId/api-tokens`, registered in
  `ROUTES_CONTEXT` and `SECTIONS_CONTEXT`, with the usual client, page, controller and helper.
- An "API tokens" item in the "My account" dropdown, pointing at the active context.
- The page heading names the owner (Personal or the organization), so it is clear whose tokens are
  shown.

**Alternatives considered:** a page under `#/account/...` was rejected, because it could not show
organization tokens.

## List

- Columns: label, scope, created, last used ("Never" when empty) and a revoke control.
- "Last used" may lag behind: the list is cached per caller, and using a token does not invalidate
  it. This is accepted.
- The secret and the hash are never shown. The id is not displayed.
- The page has a loading state, an empty state (no tokens) and an error state (the list could not
  be loaded).

## Create and resource selection

No resource type exists yet, so the form has nothing to offer on day one.

- The frontend keeps a registry of resource types. Each consuming module adds an entry: the type,
  its display name and a loader of the current owner's resources. The form offers a type and then
  a resource.
- While the registry is empty, the create form is replaced by a short explanation. List and revoke
  still work.
- A token whose type is not registered shows its raw `type #id` as scope.
- The label is required: non-blank after trimming and at most 255 code points. The backend stays
  authoritative. Duplicate labels are allowed.
- The submit button is disabled while the request is pending.

**Alternatives considered:** free-text `resourceType` and numeric `resourceId` fields were
rejected, because they let users create meaningless tokens.

## One-time secret

- After creation, an inline panel shows the raw token in a read-only field with a copy button, and
  states that it cannot be shown again. It stays until the user dismisses it.
- If copying fails or the clipboard is unavailable, the field can still be selected by hand.
- The secret lives only in component state: never in storage, the URL or logs. Leaving the page or
  switching context discards it.
- A lost secret, or a lost create response, is recovered by revoking the token and creating
  another.

## Revocation

- Revoking asks for a native confirmation (as used to deny a user) that names the label and says
  that anything using the token stops working, that requests already in progress may still
  complete and that it cannot be undone.
- Cancelling sends nothing.
- On success the row disappears.

## Roles and errors

- In an organization, any member sees the list. Create and revoke need `admin`, gated with a new
  `can()` action. The personal context counts as `owner`.

| Answer | Page behavior |
| --- | --- |
| `403` | Shows the permission-denied message; the role is refreshed |
| `404` on load | Shows Not found |
| `404` on revoke | Refetches the list |
| Expired session (`isSessionExpired`) | Stays silent |

## Security, performance and compatibility

- Labels and resource names are rendered as React text only.
- The role gate is a convenience; the backend is the security boundary.
- There is no pagination: an owner is expected to hold few tokens.
- The UI is purely additive: a new route and a new menu item, with no change to existing behavior.

## Reference

- [Frontend architecture](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/frontend.md)
- [Organizations — Frontend](https://github.com/darthjee/vega/blob/main/docs/agents/modules/auth/organizations/frontend.md)
- [Owner context](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/owner-context.md)
- [Caching](https://github.com/darthjee/vega/blob/main/docs/agents/architecture/caching.md)

## Required tests

Each case that depends on the owner is covered in both the personal and the organization context.

- Both routes resolve to the page, and a context switch from the page lands on it in the new
  context.
- The client calls the personal or organization paths matching the context.
- The secret is shown once, is gone after dismissal or remount and is never persisted.
- A failed copy, or an unavailable clipboard, leaves the field selectable.
- An empty registry replaces the create form with the explanation, while list and revoke still
  work. An unregistered type shows as `type #id`.
- A blank or over-long label is not sent, and the form cannot be submitted twice while pending.
- A cancelled confirmation sends nothing; an accepted one revokes and removes the row.
- A member below `admin` sees the list but no create or revoke controls; `admin`, `owner` and the
  personal context see them.
- A `403`, a `404` on load, a `404` on revoke and an expired session each behave as described
  under [Roles and errors](#roles-and-errors).
