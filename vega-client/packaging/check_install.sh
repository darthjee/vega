#!/bin/sh
# Installs the tarballs of check_pack.mjs in a clean Node.js 22 environment: install, version,
# upgrade and uninstall. Needs no network, root or package sources.
#
# Usage: check_install.sh <folder with current.tgz and next.tgz>
set -eu

[ "$#" -eq 1 ] || { echo "Usage: $0 <tarball folder>" >&2; exit 2; }
tarballs=$(cd "$1" && pwd)

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

export npm_config_prefix="$work/prefix"
export npm_config_cache="$work/cache"
export npm_config_offline=true
export npm_config_update_notifier=false
export npm_config_audit=false
export npm_config_fund=false
export PATH="$npm_config_prefix/bin:$PATH"

fail() {
  echo "check_install: $1" >&2
  exit 1
}

version_of() {
  tar -xzOf "$1" package/package.json |
    node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).version'
}

install_and_check() {
  npm install -g "$1" >/dev/null
  expected=$(version_of "$1")
  actual=$(vega-client --version)
  [ "$actual" = "$expected" ] || fail "expected version $expected, got $actual"
}

node -e 'process.exit(process.versions.node.split(".")[0] === "22" ? 0 : 1)' ||
  fail "Node.js 22 is required, found $(node --version)"
command -v vega-client >/dev/null 2>&1 && fail "vega-client is already installed"

install_and_check "$tarballs/current.tgz"
echo "ok: installed $(vega-client --version)"

install_and_check "$tarballs/next.tgz"
[ "$(version_of "$tarballs/current.tgz")" != "$(vega-client --version)" ] ||
  fail "the upgrade did not change the version"
echo "ok: upgraded to $(vega-client --version)"

npm uninstall -g vega-client >/dev/null
[ ! -e "$npm_config_prefix/bin/vega-client" ] && [ ! -L "$npm_config_prefix/bin/vega-client" ] ||
  fail "the executable was not removed"
[ ! -e "$npm_config_prefix/lib/node_modules/vega-client" ] || fail "the package was not removed"
echo "ok: uninstalled"
