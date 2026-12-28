# Documentation

Write a runbook, `docs/agents/release.md`: usage and flags, the steps, what counts as green (`test`, `Codacy*` ignored), exit codes, what to do when a release stops halfway (resume is not supported), and the manual release. Note that without the Docker Hub credentials the release is never marked latest.

Update the docs that describe what changes. Keep each under 300 lines.

## Files to Change
- `docs/agents/release.md` — new runbook.
- `AGENTS.md`, `docs/agents/index.md`, `docs/agents/summary.md` — link it.
- `docs/agents/folder-structure.md` — `scripts/release.sh` and `scripts/release/`.
- `docs/agents/architecture/infra.md` — latest release marking, scripts table, test images now installing `git` and `jq`.
- `docs/agents/specs/standalone-distribution/releases.md` — the assets job marks the highest release latest after the upload.
