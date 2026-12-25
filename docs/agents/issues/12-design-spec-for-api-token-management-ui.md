# Issue: Design spec for API token management UI

**Spec hub:** [docs/agents/specs/api-tokens/specs.md](docs/agents/specs/api-tokens/specs.md)

## Description

The API token design spec (#6) keeps the token management UI out of scope. This issue adds the UI
part to the same spec hub. The hub's backend parts exist and are `Ready`, so nothing blocks it.

## Solution

### What to do

- Add a `ui.md` part to the hub, covering the page where a user creates, views and revokes tokens.
- End the part with `## Reference` and `## Required tests` (`docs/agents/specs.md#conventions`).
- List the part under the hub's `## Parts` and add its `## Fold map` row, with destination
  `docs/agents/modules/auth/api-tokens/frontend.md`.
- Update the hub's `## Scope`, which still lists the management UI as out of scope.
- Leave the hub's `Status` as it is: the part is complete when this issue's pull request merges.

### Scope boundaries

- Design only: no frontend or backend code.
- In: list, create, one-time secret display and revoke, personal and organization.
- Out: editing a label, rotation, expiry, admin view of other owners' tokens, pagination.
- The token format, storage, transport and API shape of the existing parts are not re-opened. The
  gaps they leave open are filled under [API gaps](#api-gaps).

### Page and navigation

- A context-aware route, `#/api-tokens` and `#/orgs/:orgId/api-tokens`, registered in
  `ROUTES_CONTEXT` and `SECTIONS_CONTEXT`, with the usual `client/` client, page, controller and
  helper.
- An "API tokens" item in the "My account" dropdown, pointing at the active context. The page
  heading names the owner (Personal or the organization), so it is clear whose tokens are shown.
- Rejected: a page under `#/account/...`, which could not show organization tokens.

### List

- Columns: label, scope, created, last used ("Never" when empty), and a revoke control.
- "Last used" may lag behind: the list is cached per caller, and using a token does not invalidate
  it. This is accepted.
- Never the secret or the hash. The id is not displayed.
- Loading, empty and error states are defined.

### Create and resource selection

No resource type exists yet, so the form cannot offer anything to choose from on day one.

- The frontend keeps a registry of resource types. Each consuming module adds an entry: type,
  display name, and a loader of the current owner's resources. The form offers a type and then a
  resource.
- While the registry is empty, the create form is replaced by a short explanation. List and revoke
  still work.
- A token whose type is not registered shows its raw `type #id` as scope.
- Rejected: free-text `resourceType` and numeric `resourceId` fields, which let users create
  meaningless tokens.
- The label is required (non-blank after trimming, at most 255 code points). The backend stays
  authoritative. Duplicate labels are allowed.
- The submit button is disabled while the request is pending.

### One-time secret

- After creation, an inline panel shows the raw token in a read-only field with a copy button, and
  states that it cannot be shown again. It stays until the user dismisses it.
- If copying fails or the clipboard is unavailable, the field can still be selected by hand.
- The secret lives only in component state: never in storage, the URL or logs. Leaving the page or
  switching context discards it.
- A lost secret, or a lost create response, is recovered by revoking the token and creating another.

### Revocation

- A native confirmation (as used to deny a user) naming the label: anything using the token stops
  working, requests already in progress may still complete, and it cannot be undone.
- On success the row disappears.

### Roles and errors

- Organization context: any member sees the list; create and revoke need `admin`, gated with a new
  `can()` action. Personal context counts as `owner`.
- `403` shows the permission-denied message (the role is refreshed), `404` on load shows Not found,
  `404` on revoke refetches the list, and an expired session stays silent (`isSessionExpired`).

### API gaps

The UI depends on these, and the existing parts do not settle them. This issue updates `api.md`
to match.

- Route paths end in `.json` (`/api-tokens.json`, `/api-tokens/:id.json`, and the same under
  `/orgs/:orgId`), as every other API route does: the proxy forwards only `*.json` URLs to the
  backend. `api.md` writes them without the suffix.

- Creating and revoking an organization token needs the `admin` role: credential management is a
  structural write, not everyday data entry. Listing needs only membership.
- The list returns only tokens that are not revoked. It has no `revokedAt` field, so a revoked row
  could not be told apart from a live one.

### Security, performance and compatibility

- Labels and resource names are rendered as React text only.
- The role gate is a convenience; the backend is the security boundary.
- No pagination: an owner is expected to hold few tokens.
- Purely additive: a new route and menu item; no existing behavior changes.

### Testing strategy

This issue is verified by review. The part's `## Required tests` covers, for the implementation:
routing in both contexts; client paths; the secret shown once and gone after dismissal or remount,
and never persisted; copy failure; empty registry and unregistered type; label validation and
double submit; confirmation cancelled and accepted; role gating; and each error case above.

### Acceptance criteria

- The hub has `ui.md`, ending in `## Reference` and `## Required tests`.
- The hub's `## Parts` and `## Fold map` list it.
- `api.md` states the `.json` route paths, the minimum role for create and revoke, and that
  revoked tokens are not listed.
- The token format, storage and transport are unchanged.

### Dependencies

The design spec (#6) is done. The hub must not be folded (#8) before this issue merges. The UI is
implemented by #23, blocked by this issue and by the API issue (#19).
Part of the same epic split as #5/#6/#7/#8.
