# Plan: Generate standalone distribution design spec

Issue: [14-generate-standalone-distribution-design-spec.md](../../issues/14-generate-standalone-distribution-design-spec.md)

## Overview
Write the pipeline spec for the Vault-based standalone distribution under
`docs/agents/specs/standalone-distribution/`: a hub plus six parts, and its row in the specs index.
Documentation only, owned by `architect`.

## Context
The issue carries the decisions, the part layout and the edge, testing and security points to cover.
`docs/agents/specs.md` (Conventions and Pipeline specs) fixes the file format. Kerghan's
`docs/agents/standalone*` pages and `standalone/` folder are the reference, cited by GitHub URL,
never by local path.

Relevant current code: `dockerfiles/production_vega/`, `backend/src/health/`,
`backend/src/auth/auth-response.ts` (`secure: true`), `proxy/prod_configuration/rules/`,
`docker-compose.yml`, `.circleci/config.yml`, `bin/image.sh`, the demo-user migration (gated on
`STAGE`).

## Implementation Steps

### Step 1 — Check MySQL 8.4 and write the parts
Run the integration suite against `mysql:8.4.11`, using a temporary compose override kept outside
the repository that changes only the `vega_mysql_test` image:

```bash
docker-compose -f docker-compose.yml -f <override.yml> run --rm vega_tests yarn test:integration
```

Record the result in `inner-stack.md`. A failure is recorded with the fix it requires; the version
is not changed silently.

Then write `application.md`, `inner-stack.md`, `images.md`, `client.md`, `releases.md` and
`security.md`, as laid out in the issue. Each records the alternatives considered for its own
choices and ends with `## Required tests` and `## Reference`.

### Step 2 — Write the hub and index it
Write `specs.md` with the fields `Status: Ready`, `Origin: #10` and `Folded by: #16`, then goal,
scope, `## Parts` and `## Fold map`. The map covers every part and every hub `##` section except
`Parts` and `Fold map`, with destinations only under `docs/agents/` (a new `standalone.md` and
`standalone/` pages, `architecture/infra.md`, `environment-variables.md`, `external.md`).

State that the `standalone` agent owns `standalone/` and the root `images` file, that `infra` owns
the release jobs, and that an implementation issue creates `.claude/agents/standalone.md`.

Add the hub's row, with status `Ready`, to Active specs in `docs/agents/specs.md`, replacing
"none".

## Files to Change
- `docs/agents/specs/standalone-distribution/specs.md` — new hub
- `docs/agents/specs/standalone-distribution/{application,inner-stack,images,client,releases,security}.md` — new parts
- `docs/agents/specs.md` — row for the hub

## Notes
- Planned without the declared spec at `docs/agents/specs/standalone-distribution/specs.md` by user
  choice in discuss-issue: writing that spec is this issue's work.
- Keep each file within the agent-doc size ceiling in `docs/agents/contributing.md`.
- The MySQL check needs Docker.
