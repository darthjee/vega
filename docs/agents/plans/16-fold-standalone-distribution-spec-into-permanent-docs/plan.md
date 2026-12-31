# Plan: Fold standalone distribution spec into permanent docs

Issue: [16-fold-standalone-distribution-spec-into-permanent-docs.md](../../issues/16-fold-standalone-distribution-spec-into-permanent-docs.md)

## Overview
Carry out the spec's Fold map into docs/agents (architect), repoint code comments at the new pages (infra, standalone), then remove the spec and its index row.

Spec: [Standalone distribution](docs/agents/specs/standalone-distribution/specs.md)
Spec revision: `sha256:744b5048cf55ed2c121e90a842b2e4bda7a0ced0a19db86a4821a087f7efd309`
The spec wins on technical detail; the issue on scope.

## Agents involved

- [infra](infra.md)
- [standalone](standalone.md)

The documentation work below belongs to the architect.

## Architect steps

1. Run spec_fold_check (passed while planning).
2. Write every Fold map destination with its footer. Create docs/agents/standalone.md, standalone/{testing,inner-stack,images,client,security}.md, architecture/infra/releases.md (receiving the "Standalone release" section of architecture/infra/standalone.md) and backend/routes/health.md. Merge into environment-variables.md, proxy.md, security/csrf.md and architecture/infra.md.
3. Rewrite the Vault entry of external.md; link the new pages from index.md, summary.md, folder-structure.md and backend/routes.md.
4. Remove the spec directory and its row in specs.md, last, and run spec_fold_check --verify.

## Shared contracts

New locations of the spec parts, for comment repoints:

| Spec part | Permanent page (repo-relative) |
| --- | --- |
| releases.md (anchors `#smoke-test`, `#published-assets`) | `docs/agents/architecture/infra/releases.md` |
| client.md | `docs/agents/standalone/client.md` |
| images.md | `docs/agents/standalone/images.md` |
| inner-stack.md | `docs/agents/standalone/inner-stack.md` |
