# Plan: Split standalone distribution implementation (#15)

## Goal

Turn the `Ready` standalone distribution spec (`docs/agents/specs/standalone-distribution/specs.md`)
into seven implementation sub-issues of #15, and move the hub's `Status` to `Implementing`.

## Scope

- Run the spec-driven split (`/arcanum-split-issue 15`) so the seven sub-issues of the table in
  #15's `## Split` section are created on GitHub, each linked to #15 as a native sub-issue.
- Each sub-issue carries the `**Spec hub:**` pointer, its owning agent(s) and its blocked-by list,
  exactly as the table gives them. Each one also carries the decisions of #15's
  `### Implementation decisions` that belong to it (see Split mapping below).
- Set the hub `Status` to `Implementing` in `docs/agents/specs/standalone-distribution/specs.md`,
  and keep the Active specs row in `docs/agents/specs.md` consistent with it.

## Out of scope

- Writing any code, configuration, Dockerfile, CI job or test. Those belong to the seven
  sub-issues.
- The fold into permanent docs, which is #16 and happens last.
- Changing any spec part. The spec is `Ready` and stays the source of technical truth.

## Why no agent split

No specialist agent has work inside #15 itself. The `architect` coordinates the split and edits the
hub `Status` and the index row, both documentation in `docs/agents/`. The `standalone` agent is
also absent today, so it cannot be a candidate.

## Steps

1. Run `/arcanum-split-issue 15`. Choose the spec-driven split: the issue carries the spec pointer
   and the `implementation` type, so the split reads the `Ready` hub and its parts.
2. Check that the seven sub-issues match the table in #15 (titles, owners, blocked-by numbers).
   Each must carry the `**Spec hub:**` line verbatim, as the pointer rules require.
3. Each sub-issue must keep its own share of the decisions from #15 (`Gaps in the hub`,
   `Edge cases`, `Backward compatibility`, `Testing strategy`, `Security and performance`,
   `Manual prerequisites`). Attach them to the sub-issues as follows:
   - #1 backend: health body fields and `VEGA_COOKIE_SECURE` default `true`.
   - #2 proxy: forwarded-host middleware, both `rules/backend.php` files.
   - #3 infra: `base` anchor and `Makefile` local tag moved to `darthjee/dev_vega`; the
     `darthjee/` namespace rule for release scripts and compose.
   - #4 standalone and infra: `standalone` agent file and `AGENTS.md` entry, inner compose stack,
     `images` pin file, bats runner image, the environment allowlist test.
   - #5 infra and standalone: the two standalone images, the offline variant, the smoke test and
     `make standalone-smoke`; the tag-without-release rule until #7.
   - #6 standalone and infra: client, installer, `config.example`, bash 3.2 CI job.
   - #7 infra: release jobs, asset publishing, version stamping, floating-tag rule, CI variables,
     the manual prerequisites (`GITHUB_TOKEN`, Docker Hub access).
4. Set the hub `Status` to `Implementing` (the issue that creates the implementation issues sets
   it, per `docs/agents/specs.md#lifecycle`), and update the Active specs row to match.
5. Commit the hub and index changes on `issue-15` together with the plan, then push.

## Grounding in the current code

These facts confirm that the seven issues are needed and that none is already done:

- `backend/src/health/health.controller.ts` returns only `{ status: 'ok' }` for `/health.json`.
  The `app` and `version` fields are missing (issue #1).
- `backend/src/auth/auth-response.ts` sets the cookie with `secure: true` hardcoded. There is no
  `VEGA_COOKIE_SECURE` setting yet (issue #1).
- `proxy/prod_configuration/rules/backend.php` and `proxy/dev_configuration/rules/backend.php` have
  no forwarded-host middleware in `prependMiddlewares` (issue #2).
- `docker-compose.yml` line 36 tags the `base` anchor `darthjee/vega` (issue #3).
- There is no `standalone/` folder, no `dockerfiles/standalone/`, no `bin/release_*.sh`, no
  `standalone-smoke` target in the `Makefile`, and no `.claude/agents/standalone.md` (issues #4–#7).

## Verification

- The sub-issues on GitHub match the table in #15, with the pointer and blocked-by numbers.
- `docs/agents/specs/standalone-distribution/specs.md` shows `Status: Implementing`, and
  `docs/agents/specs.md` lists the standalone spec as active with that status.
- No file under `backend/`, `frontend/`, `proxy/`, `standalone/` or `dockerfiles/` changes in this
  issue's branch.

## Risks

- The split is interactive. If the user declines any sub-issue, the blocked-by numbers of the
  remaining ones must be renumbered before they are created.
- Setting `Implementing` before the sub-issues exist would leave the hub claiming work that is not
  yet tracked. Create the sub-issues first, then set the status.
