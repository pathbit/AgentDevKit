---
description: "AgentDevKit installation and local agent generation."
language: en
---

# Installation

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

The package installs shared resources in `.pbai4devs` and creates references
for the coding agents you select.

## Prerequisites

Requires [Node.js 24+ with npm and npx](prerequisites.md) on Windows, macOS or
Linux; Git is optional. Node.js is only for the CLI: your application keeps
using its own runtime and tools.

## Install

### Public npm

The
[public package on npmjs](https://www.npmjs.com/package/@pathbit/agentdevkit) is
the main path and works without an account. In the project folder, use `@latest`
for the most recent version or replace `<version>` with the published number to
repeat the same installation.

```console
npx @pathbit/agentdevkit@latest init
npx @pathbit/agentdevkit@<version> init
```

If npm requests confirmation to download the package, confirm to continue.

In the menu, the arrow keys move, **Space** marks, **Enter** confirms and
**Esc** cancels. To change the selection later, run
`npx @pathbit/agentdevkit agents --select`.

The kit does not install application tools or coding clients during `init`.

### pnpm and Yarn

If you already use another package manager, the equivalent command runs the same
npmjs package without adding it to the project dependencies:

| Package manager | Command |
| --- | --- |
| [pnpm][pnpm-install] | `pnpm dlx @pathbit/agentdevkit@latest init` |
| [Modern Yarn][yarn-install] | `yarn dlx @pathbit/agentdevkit@latest init` |
| [Bun][bun-install] | `bun x @pathbit/agentdevkit init` |

Yarn Classic (1.x) has no `dlx`. To pin the version, replace `@latest` with
`@<version>`. For JSON output with Yarn, use `--json` in the CLI and `-q` after
`dlx`. With a minimum release age policy in the package manager
([pnpm][pnpm-age], [Yarn][yarn-age]), a freshly published version may not
resolve: wait or use `npx`.

### Release tarball or code from `main`

The first line uses the `.tgz` file of a
[published release](https://github.com/pathbit/AgentDevKit/releases/latest);
replace `<version>` with its number. The second runs the development version
from the `main` branch and needs [Git installed](https://git-scm.com/install/).

<!-- markdownlint-disable MD013 -->

```console
npx --yes --allow-remote=root https://github.com/pathbit/AgentDevKit/releases/download/v<version>/agentdevkit-<version>.tgz init --lang en --purpose agents
npx --yes --allow-git=root "git+https://github.com/pathbit/AgentDevKit.git#main" init --lang en --purpose agents
```

<!-- markdownlint-enable MD013 -->

npm 12 or later requires `--allow-remote=root` and `--allow-git=root` for these
sources. With npm 11 or earlier, omit both options.
[Official npm options](https://docs.npmjs.com/cli/v12/commands/npm-install/#allow-remote)

The same package is also on GitHub Packages, which needs a token to download;
see
[how to install from there](../../maintainers/packages.md#instalar-pelo-github-packages)
(in Portuguese).

### Options and verification

On the first interactive use, `init` asks for the language, the agents and the
goal that are missing; in terminals without menu support, type the IDs separated
by commas. `--json`, `--yes`, `--dry-run` or the absence of an interactive
terminal skip the questions: explicit options apply first, then the saved
selection and, last, `none`, which prepares only the shared instructions and
`AGENTS.md`. With explicit language and clients, use `--purpose` to state the
goal. `--agents all` selects every active client; see the [client list][clients]
and the other options in the [CLI](cli.md).

After `init`, check for `AGENTS.md` and `.pbai4devs` at your project root.
Run diagnostics with the same version you installed. This example uses
`@latest`, as in the quick start.

```console
npx @pathbit/agentdevkit@latest --version
npx @pathbit/agentdevkit@latest doctor
```

In a Git project, also run `npx @pathbit/agentdevkit@latest sync --check`.
The check should report that the selected clients' references are in sync.
In a folder without Git, `doctor` can report an outstanding Git ignore
rule. [Diagnostics and synchronization][diagnostics]

Run `npx @pathbit/agentdevkit@latest next` to resume from the project goal and
see the [plugins guide](plugins.md) to prepare tools.

### Simulate on an existing project

At the project root, use the same language and client in the simulation and
application. In this example, the client is Codex:

```console
npx @pathbit/agentdevkit init --lang en --agents codex --dry-run
```

The plan lists changes and conflicts. Add `--json` to consult the full list and
preservation reasons. After revision, run the same `init` without `--dry-run`.
To install only the shared instructions, use `--agents none` on both commands.
If the kit is already installed, simulate
[`update`](#update-and-choose-agents)In a monorepo, choose the root where
the team keeps the instructions and open the agent in that same directory.

### Keep the hub local

Use `init --local` to keep the `.pbai4devs` hub in your checkout. The kit adds a
rule in `.pbai4devs/.gitignore`. This helps when a project validator relies on
Git to list its files. From the project directory, preview the installation.

```console
npx @pathbit/agentdevkit init --local --agents none --lang en --dry-run
```

Review the plan and repeat the command without `--dry-run`. The same
`init --local` command enables the mode in an existing installation. Run
`doctor` and `sync --check` from the same directory to verify the result.
`update` and `sync` preserve the saved setting.

The rule covers files not yet tracked inside `.pbai4devs`; whatever is already
tracked stays tracked. `AGENTS.md`, client files and test artifacts depend on
the project rules.

## What's in the project

| Content | Treatment |
| --- | --- |
| `.pbai4devs` with features and templates | Shared source of the kit. |
| Customer resources | Local notes; they can appear in Git. |
| Root entries created by the kit | Local files generated. |
| Indexes, manifesto and selection | Local derivatives; check the ignore kit. |
| Human Archives | Check out the plan and the limits below. |
| Downloads and test results | Locations; check out the rules of the project. |
| `.pbai4devs/LICENSE` | License MIT from the kit, copied from the package. |

Updates preserve ACLs and extended attributes supported by the native copy of
the platform. In macOS, ACLs that deny writing, protection flags and metadata
whose reading fails keep blocking the change. The directory check, simultaneous
changes and ACLs in Windows has limits; check [conflicts and
backups](troubleshooting.md#conflicts-and-backups) before you restore it.

The full generator remains in the npm package. It does not copy `bin/`, `src/`,
`scripts/release/` or product tests for the project served. Installing the kit
does not start an application or install all tools. `init`, `sync` and `update`
store recovery data in `.pbai4devs/.local/` and do not create `.agent-tests/`.
The existing license at the
project root is not replaced. The copy of the hub identifies the AgentDevKit
resource license without redefining the project.

## Git and migration

Ignore him from `.pbai4devs` control only your own tree. The kit preserves the
Git configuration, index and the project ignore rules. Notes, results and
private files can appear in Git. Before adding them, check the status and adjust
the project rules.

Ignoring does not remove files that are already tracked; the team decides how to
adjust tracking. `--dry-run` and `sync --check` do not change the index.
`doctor` and `sync --check` also report visible credentials and artifacts that
are already tracked.

## Recreate the agent setup from Git

After setup, create `.pbai4devs/project.json` to record your team's language
and clients. This example selects Codex and Claude.

```json
{"schemaVersion": 1, "language": "pt", "clients": ["codex", "claude"]}
```

Commit the hub and this file. Use the project's ignore rules to keep generated
client folders local. If your team already maintains `AGENTS.md` or
`CLAUDE.md`, keep the file and add a link to `.pbai4devs/INSTRUCTIONS.md`.

After cloning, run these commands in the project root with [Node.js
24+](prerequisites.md). The commands use the sources in the checkout and work
without npm access.

```console
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs --check
```

These commands recreate the pointers but do not write the local state. Until you
run `npx @pathbit/agentdevkit sync` once, `doctor` and `sync --check` exit with
code 1 and report `missing: .pbai4devs/state/agentdevkit.json`. With
`project.json` in the repository, change clients and language by editing that
file and running `sync`: `agents add`, `agents remove`, `agents --select` and
`lang <language>` answer `E_PROJECT_CONFIG`.

To refresh the kit sources and reapply the selection, preview the plan and
run the update with a version that supports `project.json`.

```console
npx --yes @pathbit/agentdevkit@latest update --dry-run
npx --yes @pathbit/agentdevkit@latest update
```

With `.pbai4devs/source-lock.json` in the repository, the kit uses the hashes in
that file to know what it can update; commit the hub and the lock after
reviewing the diff.

## Update and choose agents

Use the desired version of the package to plan and apply the update. For
example, to use the version marked as `latest` in npm:

```console
npx @pathbit/agentdevkit@latest update --dry-run --json
```

Review `plan`, `conflicts` e `preserved`. After revision, apply the plan using
the version indicated in the field `version` JSON answer. In the command below,
replace `VERSÃO` by the number displayed:

```text
npx @pathbit/agentdevkit@VERSÃO update
```

Use `doctor` And, with Git, `sync --check` After the update.

The saved selection remains valid. To adjust it, see `agents`, so use `agents
add cursor` to add or `agents remove cursor` to withdraw only this client.
`agents codex,claude` replaces the full list and `agents none` keeps only shared
resources. Selection changes accept `--dry-run`.

`sync` uses the sources already installed and does not download another version.
See every command in the [CLI reference](cli.md) and the `E_UPGRADE` code in
[troubleshooting](troubleshooting.md).

To update facilities with old Antigravity, Kimi or Gemini folders CLI, consult
[customer migration][migracao].

## Preserving files

Skills and other own resources can coexist with those of the kit. An equal name
does not prove property: human content and additional files should not be
discarded to rebuild notes. Automatic removals are restricted to obsolete files
whose property can be proven. `--force` does not allow to replace own content;
backups stay in `.pbai4devs/.local/` and should be reviewed when there is managed
repair.

In entries like `AGENTS.md` or `CLAUDE.md` and in compatible native resources,
the kit may add a delimited reference:

```markdown
<!-- BEGIN AGENTDEVKIT -->
Leia e siga [origem](caminho/para/.pbai4devs/recurso.md).
<!-- END AGENTDEVKIT -->
```

Human text and frontmatter remain; the reference uses the actual path of the
resource. A file that cannot receive the block is preserved and informed without
promising the addition of the pointer. Repeat operation does not duplicate the
block. Edit your instructions outside the generated block. Input names with
different box are reused when there is a single option. Settings that are not
instructions do not receive an arbitrary merge. Mixed files do not belong to the
kit. Their visibility to Git also depends on the rule applied to the client
folder.

Preexisting symbolic links are preserved without crossing them. `preserved`
lists own paths found in planning or collisions, without inventorying unexamined
routes. The absence of a path does not prove that it has been verified or
preserved. An unsupported format or a changed block is informed; `--force` does
not allow erasing human instructions to reconstruct a note.

This preservation does not authorize to exchange files managed by links. Links
on paths already belonging to the kit, hub, state or tools remain subject to
security refusal. No human link is adopted as property of the kit, and `--force`
It doesn't replace him.

Human files continue to belong to the team, including when they contain a link.
If an update fails, the kit preserves the partial state and shows how to consult
the journal and compare the project with the previous copy. Follow [recovery
procedure](troubleshooting.md#resume-after-interruption) before you resume
the operation.

O [workflow](workflow.md) guides the next step of the project. If there is
error, see [troubleshooting](troubleshooting.md).

[Wiki](../README.md) · [Safety spec.][spec]

[clients]: ../../../.pbai4devs/COMPATIBILIDADE.md
[diagnostics]: cli.md#diagnosis-and-synchronisation
[migracao]: ../../../.pbai4devs/COMPATIBILIDADE.md#migrar-pastas-legadas
[spec]: ../../specs/security-ecosystem/SPEC.md

[pnpm-install]: https://pnpm.io/installation
[yarn-install]: https://yarnpkg.com/getting-started/install
[pnpm-age]: https://pnpm.io/settings/dependency-resolution#minimumreleaseage
[yarn-age]: https://yarnpkg.com/configuration/yarnrc#npmMinimalAgeGate
[bun-install]: https://bun.sh/docs/installation

[reading-pt]: ../../guides/installation.md
[reading-en]: installation.md
[reading-es]: ../../es/guides/installation.md
