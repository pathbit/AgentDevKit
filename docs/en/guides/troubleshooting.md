---
description: "AgentDevKit diagnosis, conflicts, backups and recovery."
language: en
---

# Troubleshooting

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Start with the command, the error and the project folder. The diagnostic
examples below use public npm. In the other sections, replace
`agentdevkit` with `npx @pathbit/agentdevkit`. To test with the local checkout,
see the [development guide](../../maintainers/development.md).

## Quick diagnosis

```console
npx @pathbit/agentdevkit --version
npx @pathbit/agentdevkit doctor --target "./my project" --json
npx @pathbit/agentdevkit sync --check --target "./my project" --json
```

`doctor` checks the kit installation. For the tools, use
`agentdevkit plugins check <id>` or `agentdevkit tools check <name>`;
for the application, use the project's own tests.
Before sharing any output, remove private data and personal paths.

If `doctor` reports `client-selection-retired`, follow
[client migration][retired-clients] to choose a destination and review the
update plan.

In OpenCode 2, an isolated `skill.list` query right after startup can come back
empty even with the files present; that does not prove they are missing. Repeat
it on the already initialized server and compare with `.opencode/skills/`. The
`--standalone` mode uses a private server for the run; see the
[client documentation][opencode-cli].

If resources are missing, check the selection with `agentdevkit agents`.
To add a client, simulate `agentdevkit agents add cursor --dry-run`
with the ID you want. After reviewing, run the same command without `--dry-run`.
The `none` selection keeps the shared resources and `AGENTS.md`.
Reopen the client session if the client requires reloading the skills. Client
folders may remain because they contain your own files or resources used
by another client. [Client selection][clients]

| Symptom or code | Next action |
| --- | --- |
| `node` or `npx` not found | Follow the [prerequisites][runtime]. |
| `E401` or `E403` from the registry | On npm, check the destination; on GitHub, check [token and login][github-install] (in Portuguese). |
| `E404` when downloading the package | Check the registry, version and permission. |
| `E_ARGS` | Check the command and the quotes with `agentdevkit --help`. |
| `E_MISSING` | Confirm `--target`; initialize the correct project. |
| `E_CLIENTS_RETIRED` | Simulate `update --agents <id> --dry-run`. |
| `E_UPGRADE` | Simulate `update --dry-run` and check the local scripts. |
| `E_TARGET`, `E_SYMLINK` | Use the real folder, outside the reserved directories. |
| `E_CONFLICT` or a `conflicts` list | Review the plan and the affected files. |
| `E_STATE`, `E_BLOCK`, `E_TEMPLATE` | Restore the file; do not invent hashes. |
| `E_MANAGED_BLOCK` | Review the markers or the format; preserve your instructions. |
| `E_CHANGED` | A file changed during the operation; generate another plan. |
| `E_RECOVERY_PENDING` | Check with `agentdevkit recovery --json`. |
| `E_RECOVERY_STORE` | Preserve the journal and check its location and permissions. If the project folder moved with a pending operation, move it back to the previous path and run `recovery`. |
| `E_RECOVERY_STATE` | Check the generation and the ID of the current pending operation. |
| `plan-inspection-failed` | Review the planning failure. |
| `xattr-present`, `xattr-unverified` (macOS, in `--dry-run --json`) | Check the reported path and list the attributes with `xattr "<path>"`. |
| `E_MIGRATION_REVIEW` | Preserve the legacy state and review the reactivation. |
| `E_PLUGIN` | Check the ID and the source with `plugins info <id>`. |
| `E_TTY` | Open an interactive terminal or pass the IDs in `agents <ids>`. |
| `E_CANCELLED` (exit 130) | Selection cancelled; nothing was changed. |
| `E_PROJECT_CONFIG` | Change clients and language in `.pbai4devs/project.json` and run `sync`. |
| `E_SOURCE_LOCK` | Review the sources and hashes in `.pbai4devs/source-lock.json`. |
| `E_PATH` | Check the path given in the error: it is invalid or obstructed. |
| `E_GIT` | The Git index could not be checked and nothing was changed; check the repository. |
| `E_GIT_ENV` | Remove `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` and `GIT_INDEX_FILE` from the session. |
| `E_NESTED_GIT` | A path or the backup crosses another Git repository; check the submodules. |
| `E_STAGED` | Staged changes differ from the local files; review the index. |
| `E_BACKUP` | The backup folder was not confirmed as private: check the permissions, the ACL (macOS) and whether Git ignores the kit's local folder. |
| `E_PROTECTED_METADATA`, `E_METADATA_UNSUPPORTED` | See `error.path` and `metadataReason`; on macOS, list them with `xattr "<path>"`. |
| `E_RECOVERY_UNCERTAIN` | Check `agentdevkit recovery --json` before trying again. |
| `E_RECOVERY_BUSY` | Another operation wrote to the journal; wait and check `recovery --json`. |
| `E_RECOVERY_LIMIT` | The journal is full; preserve the history and the backups and [open an issue][issues]. |
| `E_MCP_CONFIG` | Review the JSON and the fields of the MCP manifest or of the `--from` file. |
| `E_MCP_EXISTS` | The ID already exists; use `mcp set <id>` to replace it. |
| `E_MCP_MISSING` | Check the ID with `mcp list`. |
| `E_MCP_STATE` | Review `.pbai4devs/mcp/managed.local.json`; the local record is invalid. |
| `E_CONFIG_PARSE`, `E_LEGACY_PATH` | Fix the legacy configuration indicated before `update`. |
| `E_OPERATION` | Failure with no code of its own; check `recovery --json` and `doctor`. |

## Copilot migration notice in VS Code

Older versions of AgentDevKit generated commands as
`.prompt.md` files in `.github/prompts/`. Copilot mode in VS Code offers to
migrate those files to skills. Update the kit at the project root to
recreate the commands in `.github/skills/<name>/SKILL.md`, in the workspace
itself.

```console
npx @pathbit/agentdevkit@latest update --dry-run
npx @pathbit/agentdevkit@latest update
npx @pathbit/agentdevkit@latest sync --check
```

The update removes the legacy prompts whose ownership is verified and preserves
the ones that are yours or were edited. If the diagnosis lists
`legacy-copilot-prompt-preserved`, review the reported paths before moving those
files. Reopen the Copilot session and test `/diagnosticar` or another installed
command. To keep the mirrors out of Git, use the
[Copilot exclusion rules][copilot-ignore] in the project's `.gitignore`. Keep
the backup of any earlier attempt by VS Code.
[VS Code migration guide](https://code.visualstudio.com/docs/agent-customization/migrate-customizations#convert-prompt-files-to-skills)

## Resume after an interruption

Look at the project's journal and check the generation, the ID, the phase and
the expected backup path. A `claim` can exist before the backup is complete.

```console
agentdevkit recovery --target "./my project" --json
```

While the journal is pending or invalid, the kit blocks installation, update,
synchronization, configuration changes and running tools.
`doctor` reports that the diagnosis is limited. `next`, `agents` and `lang`
can still show the readable information. An inconclusive `--dry-run` or
`sync --check` returns exit code 1 and `planStatus: "inconclusive"`.

1. Stop the processes that write to the project. Keep a copy or a checkpoint
   of the current files, including the state and files already staged in Git.
2. Compare the manifest and the available copies with the creations, removals,
   files and migrations observed in the project. Decide which changes to
   keep and check the relevant permissions.
3. Look at the journal again. If the operation is pending and the review is
   complete, replace the placeholders below with the generation and the ID
   reported by that lookup and record the decision.

   ```text
   agentdevkit recovery resolve <generation> <id> --target "./my project" --json
   ```

4. Run `doctor` and check a new plan with `--dry-run` before applying
   changes. The resolution records the decision in the journal and preserves
   public files and backups. An invalid journal requires a review of its
   evidence and blocks this resolution.

The `recovery.backup` field gives the snapshot folder of the pending operation:
`manifest.json` maps paths and planned actions to the numbered copies in
`blobs/`. The folder may not exist yet; check the available material before
comparing. The journal layout, its limits and what each platform confirms
are in [guarantees and limits](../../maintainers/limits.md) (in Portuguese).

## Conflicts and backups

Simulate before replacing a change of your own:

```console
agentdevkit update --target "./my project" --dry-run --json
```

Compare each entry in `conflicts` with what you want to keep. When you are
customizing a resource, edit the source in `.pbai4devs/`, not the generated
pointers. Use `sync` to update the files derived from it. `update` reapplies
the resources of the package that was invoked and may conflict with that
customization.

The `preserved` field gives the observed reason. `claude-metadata-unverified`
asks you to review the reference and its metadata; it does not prove ownership
or that the rule is active. It can appear when you re-enable Claude: rules
preserved on deselection are recognised if unchanged, but edited ones, or ones
left by a version older than 0.0.46, are reported. Check with
`agents add claude --dry-run --json` and compare with the sources in the hub; a
reference moved out of `.claude/rules/` is created again.
`existing-reference-satisfied` indicates an identical reference that the kit
still has not adopted. For legacy rules in `.claude/rules/`, compare the content
and the activation scope with the reported source and see whether the file has
staged content in the index before deciding.
[Claude rule scope](resources.md#synchronize-and-check)

```console
git ls-files --stage -- ".claude/rules/path/RULE.md"
git --no-optional-locks diff --cached -- ".claude/rules/path/RULE.md"
git --no-optional-locks diff -- ".claude/rules/path/RULE.md"
```

Replace the path with the reported conflict; the queries do not change the
index. Do not remove or edit the reference based on the hash alone: decide with
the people responsible for the project and repeat `update --dry-run --json`.

`--force` does not replace your own files or changed blocks. Resolve the
conflict while preserving the content you want to keep and check the plan again.
The installer may also create a copy of the pre-existing files with their
original paths. When present in the success response, the `backup` field
gives the location of that copy relative to the project. For example,

```text
.pbai4devs/.local/agentdevkit/backups/<identifier>/
```

The internal layout repeats the original paths. To recover:

1. Stop editing and make a copy of the project or a checkpoint in Git.
2. Compare the backup files with the current ones in the editor.
3. Restore only the files you want, preserving later edits;
   also check the applicable permissions and ACLs.
4. Run `doctor` and review the new plan before applying any fix.

There is no `undo` command. Copying the whole backup does not remove files that
the operation created; a full rollback requires checking the plan and the Git
diff. After a failure, compare before restoring: the reported paths may hold a
partial copy. Backups are local, may contain private data and may show up in
Git; check the ignore rules before using `git add`. They do not replace version
control.

Do not let another process write to the backup folder during `init`, `update` or
`sync`: there is a
[known failure, not yet completely fixed](../../maintainers/limits.md#falha-pendente-escritor-concorrente-na-pasta-de-backup)
(in Portuguese).

What each system preserves of ACLs and extended attributes, and when a
change is blocked, is in
[guarantees and limits](../../maintainers/limits.md#acls-e-atributos-estendidos)
(in Portuguese).

If planning, applying or a tool fails after a possible change, stop other
operations and preserve files and backups until you have reviewed the state.
Run `recovery` to find out whether an operation claimed the journal. The
pending operation persists between CLI calls. Planning or tool failures may
also require a review when there was no claim.

A failure can leave a temporary file in the operation's staging area or a
folder in the system's temporary directory, with copies of project files. Check
the reported path and its contents before removing it. Avoid editing the same
paths during installation or synchronization and review the result before
resuming work.

## Inconsistent state or pointers

If the installation still uses `.pbai4devs/estado`, run `agentdevkit update`
to migrate the data and update the scripts together. If `estado` and `state`
coexist, compare and preserve both folders before resolving the conflict;
the kit neither chooses nor overwrites one of them automatically.
If the configuration points to paths inside the old folder, change those
paths to `.pbai4devs/state` before trying again. The kit does not
rewrite the project's decisions.

`missing`, `modified` and `outdated` in `issues` indicate a missing file,
changed content or a derived file that is pending. Use `sync --check` to
inspect; if the changes to the source are intentional, run `sync` and check
again.

`removed-file-unverified` in `doctor` or `sync --check` indicates a removal
record in `derived.json` with no entry in the installed state; it may be
legitimate history. Preserve the state and the reported file and review the
source before updating; do not adjust hashes to hide the warning.
`E_MIGRATION_REVIEW` stops planning when a removal record matches the installed
state, the target is missing and would be recreated by the migration: preserve
the state and the target, if it exists, and review both; do not delete the
record to get around the error.

If `.pbai4devs/state/agentdevkit.json` is invalid, recover a local backup
consistent with the corresponding files. Personal state is not
versioned. Do not invent hashes or delete the state to hide conflicts;
ask the agent to compare the sources and plan the repair with `init`/`sync`.

Human-written entry files receive a delimited block from the kit. Edit outside
the `BEGIN AGENTDEVKIT` and `END AGENTDEVKIT` markers and do not change hashes
in the state; a modified block needs review, even with `--force`. Pre-existing
human-created links are kept without being followed, and `preserved` in the
JSON lists the paths kept under the project's control. Do not turn the hub or
paths that are already managed into links. In the `sincronizar-agentes` script,
`--force` repairs managed conflicts with a backup; the CLI blocks ownership
conflicts even with `--force`. To keep the installation and its client
selection, prefer the CLI.

## Download, platform or tool failing

Check the default destination and any mapping for the scope:

```console
npm config get registry
npm config get @pathbit:registry
```

A value in `@pathbit:registry` takes precedence over `npx --registry=...`.
If that mapping was created only for an old installation, remove
**only that key** from the file that set it. In the user's file:

```console
npm config delete @pathbit:registry --location=user
```

If the key is in the project's `.npmrc` or in environment variables, review it
there; the command above does not change those settings. Preserve the mappings
required by other dependencies and never delete the whole `.npmrc`. With no
mapping for the scope, choose the registry per run, for example
`npx --registry=https://registry.npmjs.org @pathbit/agentdevkit init`.

Public npm does not require a login to download the kit. On GitHub Packages,
use a classic token with `read:packages` and the
[specific login][github-install]
(in Portuguese). Publishing versions requires additional
permissions; logging in to the GitHub CLI (`gh`) does not configure npm
authentication automatically.

Check access to GitHub, to the npm registry and to `nodejs.org`, depending on
the step. Keep certificate and hash verification on, fix the proxy, the network
or the OS dependencies and try again; do not switch to a binary for another
architecture. The Node.js rule is in the [prerequisites](prerequisites.md).
`tools setup` reuses healthy installations; "not applicable" in a general
selection does not mean "installed", and the setup does not download browsers,
grant desktop permissions or start applications. See [tools][tools].

A lock indicates an installation that is in progress or was interrupted. Wait
for the active operation. If the process has ended, try
`agentdevkit tools unlock <name>`; only a local lock whose PID is proven dead
is removed. Do not delete active or indeterminate locks to force two
installations at the same time.

## External process running

AgentDevKit does not schedule sessions, open the calculator or start loops on
its own. An explicit tool run can open the requested application.
If something keeps running, identify the session, editor task, extension or
process that started it and stop it through the interface responsible for it.
Deleting only the logs does not stop a process that keeps writing.

## Kit files showing up in Git

Client folders and outputs such as `.opencode/opencode-loop`, `.playwright*`,
caches and reports must not be versioned. Check with `git status` and
`git check-ignore -v <path>`. If a file was already tracked, adding an ignore
rule does not remove it from Git automatically; review its removal from the
index without deleting data.

The hub's `.gitignore` does not control sibling folders: check visibility with
`git check-ignore -v` and adjust the project's rules. `shared-ignore-legacy`
indicates an old marker in `info/exclude`; if `update --dry-run --json`
plans the migration, run `update`, and the result says where the original copy
was kept. If the block is shared or uncertain, check the rules in each
worktree before adjusting. `artifact-coverage-unverified` and
`artifact-unprotected` are warnings: they indicate unproven coverage or visible
artifacts and do not block the check on their own. The diagnosis of exceptions
follows the worktree being queried; a worktree registered inside another one is
checked when you run the command in it.

To investigate without changing the rules, look up the paths and, in each
worktree, a file you chose to check:

```bash
git -C "<project>" rev-parse --git-path info/exclude
git -C "<project>" worktree list --porcelain
git -C "<worktree>" check-ignore -v --no-index -- "<path>"
```

A rule that starts with `!` is an exception. With no match, `check-ignore`
returns 1; operational errors must be investigated separately. The
`--no-index` option looks up rules even for tracked files and does not say
whether the file is in the index. Review the content and the effects before
deciding on any manual change.

With `E_GIT_ENV`, there is an environment variable that redirects the Git
repository or index. Review `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` and
`GIT_INDEX_FILE` in the session and run again without the redirections. If
sync cannot query an ancestor Git repository, check the root that Git discovers
with `git -C "<project>" rev-parse --show-toplevel`: a mount on another
file system can interrupt that discovery. Confirm which repository
and index belong to the project before changing the Git environment.

`E_NESTED_GIT` indicates that a path to be changed or the backup area crosses
another Git repository; a submodule that is not initialized yet can also block
the operation through the external index. Check the project, the submodule and
their indexes before choosing another destination; an independent submodule
outside the affected paths does not need to be removed. On Windows, `E_STAGED`
can appear for files that look independent: review the index before trying
again. The limits of these checks are in
[guarantees and limits](../../maintainers/limits.md#fronteiras-git).

To ask for help, include the OS/architecture, the Node/npm/AgentDevKit versions,
the command you ran, the exit code and the relevant part of the JSON, without
secrets. Use the [project's issues][issues] or go back to the
[index](../README.md).

[clients]: installation.md#update-and-choose-agents
[retired-clients]: ../../../.pbai4devs/COMPATIBILIDADE.md#migrar-pastas-legadas
[runtime]: installation.md#prerequisites
[tools]: ../../../.pbai4devs/scripts/preparar-ferramentas/README.md
[issues]: https://github.com/pathbit/AgentDevKit/issues
[github-install]: ../../maintainers/packages.md#instalar-pelo-github-packages
[opencode-cli]: https://opencode.ai/docs/cli/

[reading-pt]: ../../guides/troubleshooting.md
[reading-en]: troubleshooting.md
[reading-es]: ../../es/guides/troubleshooting.md
[copilot-ignore]: ../../../.pbai4devs/COMPATIBILIDADE.md#copilot-e-git
