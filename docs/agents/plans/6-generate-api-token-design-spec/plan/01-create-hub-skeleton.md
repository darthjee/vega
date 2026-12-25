# Create the hub skeleton

Create `docs/agents/specs/api-tokens/specs.md` as a pipeline hub (`docs/agents/specs.md#pipeline-specs`):
an `# API tokens` H1, then the field-list block directly under it:

```markdown
- **Status:** Drafting
- **Origin:** #6
- **Folded by:** #8
```

Add a short `## Goal`/`## Scope` (or similar) section summarizing the feature (a general,
resource-scoped token mechanism, reusable beyond the chat epic — see #5), then a `## Parts` list
naming the five parts this plan writes (`model.md`, `storage.md`, `auth-guard.md`, `api.md`,
`security.md`), and a `## Fold map` with a placeholder row per part (`drop`/path TBD — Step 07
fills in real destinations once every part's content is known).

Relies on: `docs/agents/specs.md#conventions` (one `README.md`-equivalent hub, files split by
concern) and `docs/agents/specs.md#fold-map` (row/coverage rules).

## Files to Change

- `docs/agents/specs/api-tokens/specs.md` — new pipeline hub with `Status: Drafting`, `Origin: #6`,
  `Folded by: #8`, a `## Parts` list, and a starting `## Fold map`.
