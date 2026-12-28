# Tests of the release script

Port Kerghan's `scripts/test/release.bats`, its `helpers/release.bash` and its `gh` and `sleep` stubs: real `git` against a local bare `origin`, `gh` stubbed, everything written under `$BATS_TEST_TMPDIR`.

- Keep the stubs apart from `bin/test/stubs`, whose `git` stub must not be on `PATH` here.
- The fixture holds every file `bump_version.sh` rewrites, including the two `VEGA_VERSION` stamps.
- Add cases for `Codacy*` checks: failing or pending ones are ignored on the PR and on the merge commit, and they never replace the `test` check.
- Install `git` and `jq` (`apk add --no-cache`) in both test targets of `dockerfiles/standalone_tests/Dockerfile`, and update its header comment, which says nothing is downloaded at build time.

Both Make targets must pass; they already run `bin/test`.

## Files to Change
- `bin/test/release_script.bats` — new.
- `bin/test/release_script_helper.bash` — new.
- `bin/test/release_script_stubs/{gh,sleep}` — new.
- `dockerfiles/standalone_tests/Dockerfile` — add `git` and `jq`.
