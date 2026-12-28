# Release script

Port `scripts/release.sh` and `scripts/release/{args,preflight,branch,checks,pr,merge,main_ci,tags,github_release}.sh` from Kerghan. Keep its structure: the entry point sources every part before the first checkout and ends with `{ main "$@"; exit; }`; each part has a header comment; `checks.sh` makes no `gh` call. Keep it bash 3.2 compatible.

Adaptations:

- Replace every Kerghan name and comment with vega's (usage text, `bin/release_standalone_assets.sh` as the job that marks the release latest).
- `classify_checks` skips every line whose name starts with `Codacy`, whatever its state. It serves both the PR and the merge commit waits. A green result still needs `test` to have succeeded.
- `bump_and_commit` calls vega's `scripts/bump_version.sh "$VERSION"`, which rewrites the README, both `package.json` files, `standalone/bin/vega` and `standalone/install.sh`; `git add -u` picks them all up.
- `create_github_release` keeps `--verify-tag --title <v> --generate-notes --latest=false`, and leaves an existing release as it is.

Behaviour to preserve: exit codes 1 to 5, confirmations before the merge and the tag (no input means no), `--match-head-commit` on the merge, tags never moved, the original checkout restored, the manual steps printed on failure.

## Files to Change
- `scripts/release.sh` — new, executable entry point.
- `scripts/release/*.sh` — new, the nine parts.
