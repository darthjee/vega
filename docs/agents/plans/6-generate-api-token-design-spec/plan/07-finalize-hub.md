# Finalize the fold map, flip Status to Ready, and index the hub

Once all five parts (`model.md`, `storage.md`, `auth-guard.md`, `api.md`, `security.md`) exist:

- Replace Step 01's placeholder `## Fold map` rows with real destinations — a path under
  `docs/agents/` per part (or `drop` with a reason), per `docs/agents/specs.md#fold-map`'s coverage
  rule (every part gets a row; every hub `##` section except `## Parts` and `## Fold map` gets
  one too). Likely destinations: `model.md` → a new or existing `docs/agents/modules/auth/`
  doc, `security.md` → `docs/agents/architecture/security/`, following whatever naming convention
  the rest of `docs/agents/modules/auth/` already uses — check it before picking exact paths.
- Flip the hub's `Status` field from `Drafting` to `Ready` directly — per the issue, no enhancement
  issue follows in this split to do that step, so this issue does both halves itself.
- Add this feature's row to `docs/agents/specs.md`'s "Active specs" section/table (currently
  `none`), matching whatever column shape the "Completed specs" table already uses there
  (feature description + hub link), with `Status: Ready`.

## Files to Change

- `docs/agents/specs/api-tokens/specs.md` — fill in the `## Fold map` destinations; `Status:
  Drafting` → `Ready`.
- `docs/agents/specs.md` — add the `api-tokens` hub's row under "Active specs".
