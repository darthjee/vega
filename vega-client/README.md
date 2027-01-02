# vega-client

Command line client of the vega API: connect to a channel, post to it and read it, with an API
token. `vega-client --help` lists the commands and the environment variables they use.

See the [user guide](https://github.com/darthjee/vega/blob/main/docs/agents/vega-client/user-guide.md)
to install, configure and use it.

## Supported runtime

Node.js 22 or later, on Linux and macOS. The installed package has no dependencies and needs no
compiler.

## Building

From a checkout of the vega repository:

```bash
docker-compose run --rm vega_client_tests yarn install
docker-compose run --rm vega_client_tests npm pack
```

The tarball is written to `vega-client/vega-client-<version>.tgz`. The package is not published to
any registry.

## Install and upgrade

```bash
npm install -g ./vega-client-<version>.tgz
vega-client --version
```

To upgrade, build and install the newer tarball in the same way.

## Removal

```bash
npm uninstall -g vega-client
```
