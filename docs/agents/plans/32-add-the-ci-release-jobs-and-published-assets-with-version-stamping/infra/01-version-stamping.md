# Stamp the versions

`scripts/bump_version.sh` also rewrites the column-0 `VEGA_VERSION="x.y.z"` line of `standalone/bin/vega` and `standalone/install.sh`; `requested_version="${VEGA_VERSION:-}"` stays untouched. Replace every `sed -i ''` with a portable temp-file rewrite (`sed ... > tmp && cat tmp > file`), which keeps file modes.

Add `bin/test/bump_version.bats`: copy the README, both `package.json` files and both standalone scripts into `$BATS_TEST_TMPDIR`, stub `git rev-parse --show-toplevel`, and check all stamps and the executable bits. Add a test that the stamps in the repository equal the `backend/package.json` version.

Relies on: [client.md, Stamp lines](../../../specs/standalone-distribution/client.md#stamp-lines)

## Files to Change
- `scripts/bump_version.sh` — stamp the two standalone files; portable `sed`
- `bin/test/bump_version.bats` — new
