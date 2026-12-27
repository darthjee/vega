# Wire Make, compose tests and docs
- `Makefile`: add `standalone-smoke` (see the shared contract) and list it in `.PHONY`.
- `docker-compose.yml`: add `bin/test` to the commands of `standalone_tests` and
  `standalone_tests_bash32`, and update the comment above them.
- Docs: describe the Dockerfile, the build script and the target in
  `docs/agents/architecture/infra.md` and `folder-structure.md`, and in
  `.claude/agents/infra.md`. The permanent standalone docs are #16.

## Files to Change
- `Makefile`, `docker-compose.yml`
- `docs/agents/architecture/infra.md`, `docs/agents/folder-structure.md`
- `.claude/agents/infra.md`
