---
description: Implementation notes on the kit's scripts and tools, for AgentDevKit maintainers.
---

# Kit implementation notes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Maintenance text taken out of the guides installed in projects. How to use each
script stays in the README of its folder, in `.pbai4devs/scripts/`.

## Utilities in `scripts/lib`

`runtime.mjs` centralizes the Node.js 24+ requirement, the repository root, and
the identification of the executed file. It does not install runtimes or
configure the machine.
It also looks for optional executables on the PATH without starting a shell.

`managed-content.mjs` delimits the Markdown blocks the kit can manage.
`managed-toml.mjs` reads blocks from old Gemini CLI installations to validate and
remove references whose ownership was recorded.
`managed-toml-parser.mjs` uses `smol-toml.cjs` to validate the document before
locating the prompt and recognizing its managed block. The bundle is
[smol-toml 1.9.1](https://github.com/squirrelchat/smol-toml),
distributed with `smol-toml.LICENSE` (BSD-3-Clause), with no dependency on the
target project. Removing a block may reserialize the value of the TOML prompt.

`gitignore.mjs` detects conflicting rules and coordinates the local migration.
`legacy-exclude.mjs` recognizes the exact block of version 0.0.21 with a single
worktree. `legacy-exclude-write.mjs` writes a private backup of the original
before publishing the preserved rules. Conflicts stay pending for review.

`collectErrorDiagnostics`, in `error-reporting.mjs`, collects own data without
running getters or proxy traps; unsafe data or data beyond the limit is flagged
as truncated. Other accesses to errors are not covered.

`recovery-effects.mjs` classifies the parsed options so that the CLI applies the
recovery barrier before dispatching. `plugins list` and `plugins info` are
queries. `tools` and the `plugins install` and `plugins check` actions are
opaque. Planning may use a private stage.

`project-recovery.mjs` inspects, starts, finishes, and resolves operations in
the journal shared by the CLI and by direct sync. The `recovery-store.mjs`,
`recovery-records.mjs`, and `recovery-backup.mjs` modules handle storage, the
records, and the check of backups.

`adapters.mjs` reads the client policy and generates `mirrors.conf`.
`adapter-manifest.mjs` provides the canonical header that the inspector also uses
to recognize the selection with no clients.

`claude-legacy-exact.mjs` recognizes only one exact legacy format of Claude
reference. Recognition does not assign ownership or prove that the rule is
active.

`catalog.mjs` identifies syntax errors in external JSON by path, without
including excerpts of the content. Other diagnostics are not covered.
On syntax errors, the local JSON readers of `prepare-tools` and
`manage-external-skills` report the file type without copying its content or
path. Read errors keep their code and message; other parsers are not covered.

`xattr-probe.mjs` queries specific attributes and ACLs on macOS and detects
listable attributes on Linux. Inconclusive results do not prove absence.
`native-metadata.mjs` handles the preparation, check, and publishing of
replacements with metadata, including DACL and alternate streams on NTFS.

`file-owner.mjs` identifies POSIX files whose owner would change or whose
readability by the owner cannot be assumed. Groups, ACLs, and concurrent changes
require additional checks.

`state-path.mjs` identifies the current or legacy state without splitting data;
two simultaneous folders or symbolic links require resolving the conflict before
use.

## Synchronizer modules

- [SCRIPT.mjs][SCRIPT.mjs] provides the CLI, the public exports, and the entry
  point for the private stage. [private-stage.mjs][private-stage.mjs] checks the
  identity of the stage before allowing operations in that mode.
  [synchronize.mjs][synchronize.mjs] builds the plan, checks the preconditions,
  and produces the `--check` report.
- [manifest.mjs][manifest.mjs] resolves the client selection and the
  destinations. [references.mjs][references.mjs] handles the reference formats.
  [projections.mjs][projections.mjs] derives the catalogs and root entries,
  including the removal of files with proven ownership.
- [workspace.mjs][workspace.mjs] checks the limits and identity of paths.
  [operations.mjs][operations.mjs] orders the writes and removals, captures the
  expected bytes, and uses [git-safety.mjs][git-safety.mjs] for Git queries.
  [derived-state.mjs][derived-state.mjs] preserves the ownership records.
- [metadata.mjs][metadata.mjs] concentrates the metadata checks.
  [apply.mjs][apply.mjs] applies the plan and records the recovery.
  [backup.mjs][backup.mjs] checks the additional backups requested by `--force`.

## Candidate tools

Other candidates depend on need, with adoption after product and architecture
are defined; this setup does not add dependencies to the application.

| Candidate | When to consider |
| --- | --- |
| [emulate][emulate] | Emulate services used by integrations and CI. |
| [agent-eval][eval] | Compare agents with credentials and infrastructure. |
| [issue-graph][issues] | Query issues through `gh` or authenticated Linear. |
| [konsistent][consistency] | Apply structural standards in a TS project. |
| [phase][performance] | Analyze the performance of an existing frontend. |
| [dev3000][debug] | Debug server/browser with prepared runtime and proxy. |
| [bash-tool][sdk], [AI SDK][ai] | Implement agents on the approved stack. |

`next-browser` is archived. `before-and-after` is a skill in the current code;
the old npm CLI does not represent that format. The `agent-skills` collections
are skill sources, not additional CLIs. Import resources through the project
flow.

[Back to maintenance](README.md)

[SCRIPT.mjs]: ../../.pbai4devs/scripts/sync-agents/SCRIPT.mjs
[private-stage.mjs]: ../../.pbai4devs/scripts/sync-agents/private-stage.mjs
[synchronize.mjs]: ../../.pbai4devs/scripts/sync-agents/synchronize.mjs
[manifest.mjs]: ../../.pbai4devs/scripts/sync-agents/manifest.mjs
[references.mjs]: ../../.pbai4devs/scripts/sync-agents/references.mjs
[projections.mjs]: ../../.pbai4devs/scripts/sync-agents/projections.mjs
[workspace.mjs]: ../../.pbai4devs/scripts/sync-agents/workspace.mjs
[operations.mjs]: ../../.pbai4devs/scripts/sync-agents/operations.mjs
[git-safety.mjs]: ../../.pbai4devs/scripts/sync-agents/git-safety.mjs
[derived-state.mjs]: ../../.pbai4devs/scripts/sync-agents/derived-state.mjs
[metadata.mjs]: ../../.pbai4devs/scripts/sync-agents/metadata.mjs
[apply.mjs]: ../../.pbai4devs/scripts/sync-agents/apply.mjs
[backup.mjs]: ../../.pbai4devs/scripts/sync-agents/backup.mjs
[emulate]: https://github.com/vercel-labs/emulate
[eval]: https://github.com/vercel-labs/agent-eval
[issues]: https://github.com/vercel-labs/issue-graph
[consistency]: https://github.com/vercel-labs/konsistent
[performance]: https://github.com/vercel-labs/phase
[debug]: https://github.com/vercel-labs/dev3000
[sdk]: https://github.com/vercel-labs/bash-tool
[ai]: https://github.com/vercel/ai

[reading-en]: kit-internals.md
[reading-pt]: ../pt-BR/maintainers/kit-internals.md
[reading-es]: ../es/maintainers/kit-internals.md
