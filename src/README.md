---
description: CLI and installer code of AgentDevKit.
---

# Package code

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

CLI, installation, language, and next steps use the shared resources.
This directory is not part of the resources installed in projects.

| Module | Responsibility |
| --- | --- |
| `cli.mjs` | Stable entry point for the CLI. |
| `cli/` | Arguments, execution, output, warnings, and recovery report. |
| `install.mjs` | Installation, sync, and diagnosis API used by the CLI. |
| `installation/` | Plan, stage, managed files, and transaction. |
| `config.mjs` | Paths, version, and package metadata. |
| `adapters/` | Access to the shared agent layouts. |
| `i18n.mjs` and `next.mjs` | Languages and guidance for the next action. |
| `legacy-documentation.mjs` | Evidence and journey to document an existing system. |
| `plugins.mjs` | Optional catalog and forwarding to the local managers. |
| `installed-language.mjs` | Language of a command run without `--lang`. |

In `installation/`, `plan.mjs` coordinates the plan. `prepare-stage.mjs`
prepares the private copy and `stage-cleanup.mjs` handles its cleanup and its
diagnostics. `plan-state.mjs` reconciles the proposal with the recorded state and
`native-outputs.mjs` reconciles references with the project destinations.
`apply.mjs` revalidates the plan before writing and uses `publish-file.mjs` to
publish files. `state.mjs`, `legacy-state.mjs`, `ownership.mjs`, and
`git-index.mjs` concentrate reading, migration, ownership, and index checks.
`filesystem.mjs` holds the safe path and file operations, and `source-lock.mjs`
records the hub sources of a versioned project.

For a hub installed by an earlier version, `earlier-hub.mjs` recognizes it,
`legacy-layout.mjs` moves its resources to the current names, and
`earlier-mirrors.mjs` regenerates its client files in a private stage, so that
unedited ones can be removed. The shared Git, metadata, and recovery controls
live in `.pbai4devs/scripts/lib/`.

What the installer guarantees regarding hardlinks, ACLs, and stage cleanup
failures is in
[guarantees and limits](https://github.com/pathbit/AgentDevKit/blob/main/docs/maintainers/limits.md).

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
