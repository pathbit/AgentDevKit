---
description: Quick guide to developing and validating AgentDevKit.
---

# Developing AgentDevKit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Start with Git, Node.js 24+, and npm. `npm ci` removes `node_modules` before
installing; preserve any local content of that folder. At the root of the
checkout:

```console
npm ci --ignore-scripts
npm run check
npm test
```

The `main` branch receives the changes and is the source of releases. Automatic
publishing depends on CI passing on `main` and on the package version.

`npm run check` checks structure and links. To include Markdown lint, prepare
`markdownlint-cli2` with the
[tools script](../../.pbai4devs/scripts/prepare-tools/README.md).
The `npm run verify` profile prepares the tool before the check.

## Compose environment

The application is a CLI: each run ends and neither opens a port nor keeps a
service, database, or volume. To run it in an isolated Linux, install Docker
with Compose and GNU Make (the targets require a POSIX shell) and make the image
available once:

```console
docker pull node:24-bookworm
make doctor
make up
```

`make up` prints the version using the local image, with no network in the
container and with the checkout mounted read-only; it does not test the
published package. `make down` and `make logs` explain the cycle without removing
Docker resources. Without Make, see the CLI help with:

```console
cd infra/compose
docker compose -p adk-cli -f compose.local.yml run --rm --pull never cli
```

| Target | What it does |
| --- | --- |
| `make setup` | Checks the prerequisites and uses `npm ci --ignore-scripts`; refuses to run if `node_modules` already exists. |
| `make lint`, `make test` | Forward to the npm commands above. |
| `make build` | Writes to `.agent-tests/release/<version>/`; refuses an existing folder for the same version. |

Before another build, review and preserve the previous artifact elsewhere and
avoid simultaneous builds: the Makefile check is not atomic. `npm run
build` and `npm run verify` do not use this Make protection: they reuse an
equivalent output or refuse a divergence, preserving the previous folder. After
checking the package, `verify` creates a marked copy in an exclusive directory in
`.agent-tests/release/` or in `RUNNER_TEMP`, when set; review copies and
leftovers before removing them.

On Windows, use Docker Desktop configured for Linux containers; this setup still
needs to be checked on that system. The `.dockerignore` limits future build
contexts and does not filter the content of a Compose bind mount; broad patterns
such as `tmp`, `temp`, and `playwright*` directories also exclude code with those
names from the context.

## Where to work

| Folder | Content |
| --- | --- |
| [`src/`](../../src/README.md) | CLI and installer code. |
| [`bin/`](../../bin/README.md) | Package executable. |
| [`tests/`][tests] | Product tests. |
| [`scripts/`][scripts] | Check, build, and publishing. |
| [`examples/`][examples] | Examples to study the result. |
| [`.pbai4devs/`](../../.pbai4devs/README.md) | Shared agent resources. |
| [`docs/`](../README.md) | Guides, decisions, and specs. |

The executable in `bin/` checks the runtime before loading the entry point in
`src/cli.mjs`. The CLI applies the recovery barrier before dispatching the
operations. `src/install.mjs` exposes the planning and application used by the
CLI and the tests. See the [module architecture][architecture].

When you change a command, check arguments, help, JSON output, and languages.
When you change an ownership, publishing, or recovery utility in
`.pbai4devs/scripts/lib/`, check the CLI flow and the
[installed synchronizer][sync].

## Choose the next action

| Goal | Command |
| --- | --- |
| Learn the local CLI commands | `npm run cli -- --help` |
| Run a command with the local code | `npm run cli -- <command>` or `node bin/agentdevkit.mjs <command>` |
| Run the local code on another project | `node bin/agentdevkit.mjs next --intent run --target "../My project"` |
| Test the agent menu in the checkout | `npm run cli -- init` or `npm run cli -- agents --select` |
| Generate examples from the publishable sources | `npm run examples` |
| Run the eight example scenarios | `npm run test:examples` |
| Check resources and documentation | `npm run check` |
| Test the product | `npm test` |
| Prove the already installed Vercel catalog CLIs | `node .pbai4devs/scripts/prepare-tools/tests/SMOKE_VERCEL.mjs` |
| Prove the desktop (graphical session and Chrome) | `node .pbai4devs/scripts/prepare-tools/tests/SMOKE_DESKTOP.mjs` |
| Check everything and the real package | `npm run verify` |
| Generate only the tarball, preserving an existing release | `make build` |

`generate` is an alias for generating the examples. `agents:sync` syncs a local
agent configuration of the checkout itself, when explicitly adopted. The npm
example commands use the publishable sources of the hub.
To assess a project's selection, run the [maturity script][maturity] installed
in it.

Edit sources and templates, not the generated files. Tests and fixtures go into
Git; reports and caches stay local. Generated examples go to a temporary folder
outside Git. Before submitting a change, follow
[contributing](../../CONTRIBUTING.md) and the [delivery review][review].
[Publishing](maintenance.md) reuses the artifact approved by CI.

[Wiki](../README.md) · [Examples][examples]

[review]: ../../.pbai4devs/commands/review-delivery/COMMAND.md
[architecture]: ../../src/README.md
[sync]: ../../.pbai4devs/scripts/sync-agents/README.md
[maturity]: ../../.pbai4devs/scripts/test-maturity/README.md
[tests]: https://github.com/pathbit/AgentDevKit/tree/main/tests
[scripts]: https://github.com/pathbit/AgentDevKit/tree/main/scripts
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples

[reading-en]: development.md
[reading-pt]: ../pt-BR/maintainers/development.md
[reading-es]: ../es/maintainers/development.md
