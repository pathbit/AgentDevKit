---
description: "AgentDevKit installation and local agent generation."
language: en
---

# Installation

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

The package contains the generator and the shared sources. Installation
prepares `.pbai4devs` and creates only the pointers for the agents you choose.

## Prerequisites

Requires [Node.js 24+ with npm and npx](prerequisites.md) on Windows, macOS or
Linux; Git is optional. Node.js is only for the CLI: the application keeps
using its own runtime and its own tools.

## Install

### Public npm

The
[public package on npmjs](https://www.npmjs.com/package/@pathbit/agentdevkit) is
the main route and works without an account. In the project folder, use
`@latest` for the most recent version or replace `<version>` with the published
number to repeat the same installation.

```console
npx @pathbit/agentdevkit@latest init
npx @pathbit/agentdevkit@<version> init
```

If npm asks for confirmation to download the package, confirm to continue.

In the menu, the arrows move, **Space** toggles, **Enter** confirms and **Esc**
cancels. To change the selection later, run
`npx @pathbit/agentdevkit agents --select`.

The kit does not install the application's tools or the coding clients during
`init`.

### pnpm, Yarn and Bun

If you already use another package manager, the equivalent command runs the same
npmjs package without adding it to the project's dependencies:

| Package manager | Command |
| --- | --- |
| [pnpm][pnpm-install] | `pnpm dlx @pathbit/agentdevkit@latest init` |
| [Modern Yarn][yarn-install] | `yarn dlx @pathbit/agentdevkit@latest init` |
| [Bun][bun-install] | `bun x @pathbit/agentdevkit@latest init` |

Yarn Classic (1.x) has no `dlx`. To pin the version, replace `@latest` with
`@<version>`; to check it, replace `init` with `--version`. In the verification
commands, use the same package manager prefix. To produce JSON with Yarn, use
`--json` in the CLI and `-q` after `dlx`. With a minimum release age policy in
the package manager ([pnpm][pnpm-age], [Yarn][yarn-age]), a newly published
version may not resolve: wait or use `npx`.

### Release tarball or code from `main`

The first line uses the `.tgz` file of a
[published release](https://github.com/pathbit/AgentDevKit/releases/latest);
replace `<version>` with its number. The second runs the development version
from the `main` branch and requires
[Git to be installed](https://git-scm.com/install/). The commands the kit
suggests name the published package with the same version number; on `main`,
run them with the same `git+https` prefix.

<!-- markdownlint-disable MD013 -->

```console
npx --yes --allow-remote=root https://github.com/pathbit/AgentDevKit/releases/download/v<version>/agentdevkit-<version>.tgz init --lang en
npx --yes --allow-git=root "git+https://github.com/pathbit/AgentDevKit.git#main" init --lang en
```

<!-- markdownlint-enable MD013 -->

npm 12 or later requires `--allow-remote=root` and `--allow-git=root` for these
sources. On npm 11 or earlier, omit both options.
[Official npm options](https://docs.npmjs.com/cli/v12/commands/npm-install/#allow-remote)

The same package is also on GitHub Packages, which requires a token to
download; see
[how to install from there](../../maintainers/packages.md#instalar-pelo-github-packages)
(in Portuguese).

### Options and verification

On the first interactive use, `init` asks for whichever of the language and the
agents are missing; in terminals that do not support the menu, type the IDs
separated by commas. `--json`, `--yes`, `--dry-run` or the lack of an
interactive terminal skip the questions: the explicit options apply first, then
the saved selection and, last, `none`, which prepares only the shared
instructions and `AGENTS.md`. `--purpose` is optional and only changes the next
step shown. `--agents all` selects all active clients;
see the [client list][clients] and the other options in the [CLI](cli.md).

When `init` finishes, check that `AGENTS.md` and the `.pbai4devs` folder exist
at the project root. Run the diagnosis with the same version you installed.
This example uses `@latest`, like the quick start.

```console
npx @pathbit/agentdevkit@latest --version
npx @pathbit/agentdevkit@latest doctor
```

In a project with Git, also run
`npx @pathbit/agentdevkit@latest sync --check`. The check should report that
the pointers of the chosen clients are synchronized. Without Git, `doctor`
finishes and warns that the check of the files visible to Git is left until
after Git is initialized.
[Diagnosis and synchronization][diagnostics]

Run `npx @pathbit/agentdevkit@latest next` to pick up from the project's goal
and see the [plugins guide](plugins.md) to prepare tools.

### Simulate on an existing project

At the project root, use the same language and client when simulating and when
applying. In this example, the client is Codex:

```console
npx @pathbit/agentdevkit init --lang en --agents codex --dry-run
```

The plan lists changes and conflicts. Add `--json` to see the full list and the
reasons for preservation. After the review, run the same `init` without
`--dry-run`. To install only the shared instructions, use `--agents none` in
both commands. If the kit is already installed, simulate
[`update`](#update-and-choose-agents). In a monorepo, choose the root where
the team keeps the instructions and open the agent in that same directory.

### Use the hub only in the local checkout

Use `init --local` when you want to keep the `.pbai4devs` hub in your checkout.
The kit writes the rule to `.pbai4devs/.gitignore`. This also helps when a
project validator uses Git's file listing to select its own files. In the
project folder, simulate the installation.

```console
npx @pathbit/agentdevkit init --local --agents none --lang en --dry-run
```

Review the plan and repeat the command without `--dry-run`. The same
`init --local` turns the mode on in an existing installation. Use `doctor` and
`sync --check` in the same folder to check the result. `update` and `sync`
preserve the saved choice.

The rule applies to files not yet tracked inside `.pbai4devs`; what is already
tracked stays tracked. `AGENTS.md`, client files and test artifacts depend on
the project's rules.

## What stays in the project

| Content | Handling |
| --- | --- |
| `.pbai4devs` with resources and templates | Shared source of the kit. |
| Resources in the clients | Local pointers; they may appear in Git. |
| Root entries created by the kit | Generated local files. |
| Root `README.md` | A minimal one, created only when the project has none. |
| Indexes, manifest and selection | Local derived files; check the kit's ignore file. |
| Human-written files | Check the plan and the limits below. |
| Downloads and test results | Local; check the project's rules. |
| `.pbai4devs/LICENSE` | The kit's MIT license, copied from the package. |

Updates preserve the ACLs and extended attributes supported by the platform's
native copy; the cases in which the change is blocked are in
[guarantees and limits](../../maintainers/limits.md#acls-e-atributos-estendidos)
(in Portuguese).

The full generator stays in the npm package. It does not copy `bin/`, `src/`,
`scripts/release/` or the product's tests to the target project.
Installing the kit does not start an application or install every tool.
`init`, `sync` and `update` keep recovery data in `.pbai4devs/.local/`
and do not create the `.agent-tests/` folder.
An existing license at the project root is not replaced. The copy in the hub
identifies the license of the AgentDevKit resources, without redefining the
project's.

## Git

The ignore file in `.pbai4devs` controls only its own tree. The kit preserves
the project's Git configuration, index and ignore rules. Pointers, results and
private files may appear in Git. Before adding them, check the status and
adjust the project's rules.

Ignoring does not remove files that are already tracked; the team decides how to
adjust tracking. `--dry-run` and `sync --check` do not change the index.
`doctor` and `sync --check` also report visible credentials and artifacts that
are already tracked.

## Recreate the agents from Git

After installing the kit, create `.pbai4devs/project.json` to record the
team's clients and language. This example uses Codex and Claude.

```json
{"schemaVersion": 1, "language": "en", "clients": ["codex", "claude"]}
```

Commit the hub and this file. Use the project's ignore rules to keep the folders
generated for the clients local. If the team already has an `AGENTS.md` or
`CLAUDE.md`, keep the file and add a link to `.pbai4devs/INSTRUCTIONS.md`.

After cloning, run the following at the root with
[Node.js 24+](prerequisites.md). The command uses the sources in the repository
itself and needs no access to npm.

```console
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs --check
```

These commands recreate the pointers but do not write the local state. Until you
run `npx @pathbit/agentdevkit sync` once, `doctor` and `sync --check` exit with
code 1 and report `missing: .pbai4devs/state/agentdevkit.json`. With
`project.json` in the repository, change clients and language by editing that
file and running `sync`: `agents add`, `agents remove`, `agents --select` and
`lang <language>` respond with `E_PROJECT_CONFIG`.

To update the sources distributed by the kit and reapply the selection, check
the plan and run the update with a version that recognizes `project.json`.

```console
npx --yes @pathbit/agentdevkit@latest update --dry-run
npx --yes @pathbit/agentdevkit@latest update
```

With `.pbai4devs/source-lock.json` in the repository, the kit uses the hashes in
that file to know what it can update; commit the hub and the lock after
reviewing the diff.

## Update and choose agents

Use the version of the package you want when planning and applying the update.
For example, to use the version tagged `latest` on npm:

```console
npx @pathbit/agentdevkit@latest update --dry-run --json
```

Review `plan`, `conflicts` and `preserved`. After the review, apply the plan
using the version given in the `version` field of the JSON response. In the
command below, replace `VERSION` with the number shown:

```text
npx @pathbit/agentdevkit@VERSION update
```

Use `doctor` and, with Git, `sync --check` after the update.

The saved selection remains valid. To adjust it, check `agents`, then use
`agents add cursor` to add or `agents remove cursor` to remove only that
client. `agents codex,claude` replaces the whole list and `agents none` keeps
only the shared resources. Selection changes accept `--dry-run`.

`sync` uses the sources already installed and does not download another version.
See every command in the [CLI reference](cli.md) and the `E_UPGRADE` code in
[troubleshooting](troubleshooting.md).

To update installations that have old Antigravity, Kimi or Gemini CLI folders,
see [client migration][migracao].

## Preserving files

Your own skills and other resources can coexist with the kit's. A matching name
does not prove ownership: human-written content and additional files must not
be discarded to rebuild pointers. Automatic removals are restricted to obsolete
files whose ownership can be proven. `--force` does not authorize replacing
your own content; backups are kept in `.pbai4devs/.local/` and must be reviewed
whenever a managed repair takes place.

In entry files such as `AGENTS.md` or `CLAUDE.md` and in compatible native
resources, the kit may add a delimited reference:

```markdown
<!-- BEGIN AGENTDEVKIT -->
Read and follow [source](path/to/.pbai4devs/resource.md).
<!-- END AGENTDEVKIT -->
```

Human-written text and frontmatter stay, and repeating the operation does not
duplicate the block: edit your instructions outside it. A file that cannot
receive the block is preserved and reported. Pre-existing symbolic links are
preserved without being followed and never come to belong to the kit; `--force`
neither replaces them nor deletes human-written instructions to rebuild a
pointer. The `preserved` field lists what planning found; the absence of a path
does not prove that it was checked or preserved. If an update fails, follow the
[recovery procedure](troubleshooting.md#resume-after-an-interruption)
before resuming. The edge cases are in
[guarantees and limits](../../maintainers/limits.md#arquivos-humanos-blocos-e-links)
(in Portuguese).

The [workflow](workflow.md) guides the project's next stage.
If there is an error, see [troubleshooting](troubleshooting.md).

[Wiki](../README.md) · [Security spec][spec] (in Portuguese)

[clients]: ../../../.pbai4devs/COMPATIBILIDADE.md
[diagnostics]: cli.md#diagnosis-and-synchronization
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
