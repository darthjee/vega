# infra Plan: Fold standalone distribution spec into permanent docs

Main plan: [plan.md](plan.md)

## Shared contracts

| Spec part | Permanent page (repo-relative) |
| --- | --- |
| releases.md (anchors `#smoke-test`, `#published-assets`) | `docs/agents/architecture/infra/releases.md` |
| client.md | `docs/agents/standalone/client.md` |
| images.md | `docs/agents/standalone/images.md` |
| inner-stack.md | `docs/agents/standalone/inner-stack.md` |

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:744b5048cf55ed2c121e90a842b2e4bda7a0ced0a19db86a4821a087f7efd309`
The spec wins on technical detail; the issue on scope.

## Implementation Steps

### Step 1 — Repoint spec comments
Change only the comment lines that point at `docs/agents/specs/standalone-distribution/`, using the table above. No code change. The pages are written by the architect in the same PR. Report (without fixing) any difference you notice between the spec and the current code in your scope.

## Files to Change
- `bin/build_standalone.sh`, `bin/release_vega.sh`, `bin/release_standalone.sh`, `bin/release_standalone_assets.sh`, `bin/lib/release.sh`, `bin/lib/platform_image.sh`, `dockerfiles/standalone/Dockerfile`
