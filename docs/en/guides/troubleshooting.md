---
description: "AgentDevKit diagnosis, conflicts, backups and recovery."
language: en
---

# Troubleshooting

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Start with the command, error and project folder. The diagnostic examples below
use public npm. In the other sections, replace `agentdevkit` by
`npx @pathbit/agentdevkit`. To test with a local checkout, see the
[development guide](../../maintainers/development.md) (in Portuguese).

## Quick Diagnosis

```console
npx @pathbit/agentdevkit --version
npx @pathbit/agentdevkit doctor --target "./meu projeto" --json
npx @pathbit/agentdevkit sync --check --target "./meu projeto" --json
```

`doctor` check the installation of the kit. For tools, use `agentdevkit plugins
check <id>` or `agentdevkit tools check <nome>`; for the application, use the
project's own tests. Before sharing an output, remove private data and personal
paths.

If `doctor` indicate `client-selection-retired`, follow [customer
migration][retired-clients] to choose a destination and review the update plan.

In OpenCode 2, an isolated `skill.list` query right after startup can come back
empty even with the files present; that does not prove they are missing. Repeat
it on the already initialized server and compare with `.opencode/skills/`.
`--standalone` mode uses a private server for the run; see the
[client documentation][opencode-cli].

If you lack resources, check the selection with `agentdevkit agents`. To include
a client, simulate `agentdevkit agents add cursor --dry-run` with the desired
ID. After reviewing, run the same command without `--dry-run`. Selection `none`
keeps the resources shared and `AGENTS.md`. Reopen the client session if it
requires reloading the skills. Client folders may remain by containing own files
or resources used by another client. [Selection of customers][clients]

| Symptoms or code | Next action |
| --- | --- |
| `node` or `npx` not found | Go on. [without Node/npm][runtime]. |
| `E401` or `E403` no registry | At npm, check out the destination; at GitHub, check [token and login][github-install] (in Portuguese). |
| `E404` while downloading package | Check register, version and permission. |
| `E_ARGS` | Check command and quote with `agentdevkit --help`. |
| `E_MISSING` | Confirm `--target`; initialize the correct project. |
| `E_CLIENTS_RETIRED` | Simulate `update --agents <id> --dry-run`. |
| `E_UPGRADE` | Simulate `update --dry-run` and check out the local scripts. |
| `E_TARGET`, `E_SYMLINK` | Use the real folder outside the reserved directories. |
| `E_CONFLICT` or list `conflicts` | Review the affected plan and files. |
| `E_STATE`, `E_BLOCK`, `E_TEMPLATE` | Restore the file; do not invent hashes. |
| `E_MANAGED_BLOCK` | Review bookmarks or format; preserve your instructions. |
| `E_CHANGED` | A file changed during the operation; manages another plan. |
| `E_RECOVERY_PENDING` | Consult with `agentdevkit recovery --json`. |
| `E_RECOVERY_STORE` | Preserve the diary and check the location and permissions. |
| `E_RECOVERY_STATE` | Check the generation and ID of the current pending. |
| `plan-inspection-failed` | Review the planning failure. |
| `xattr-present`, `xattr-unverified` (macOS, in `--dry-run --json`) | Check the reported path and list the attributes with `xattr "<path>"`. |
| `E_MIGRATION_REVIEW` | Preserve the legacy state and review the reactivation. |
| `E_PLUGIN` | Check ID and source with `plugins info <id>`. |
| `E_TTY` | Open an interactive terminal or pass the IDs to `agents <ids>`. |
| `E_CANCELLED` (exit 130) | Selection cancelled; nothing was changed. |
| `E_PROJECT_CONFIG` | Change clients and language in `.pbai4devs/project.json` and run `sync`. |
| `E_SOURCE_LOCK` | Review sources and hashes in `.pbai4devs/source-lock.json`. |
| `E_PATH` | Check the path named in the error: it is invalid or obstructed. |
| `E_GIT` | The Git index could not be verified and nothing was changed; check the repository. |
| `E_GIT_ENV` | Unset `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` and `GIT_INDEX_FILE` in the session. |
| `E_NESTED_GIT` | A path or the backup crosses another Git repository; check submodules. |
| `E_STAGED` | Staged changes differ from the local files; review the index. |
| `E_BACKUP` | The backup folder was not confirmed as private: check permissions, ACL (macOS) and that Git ignores the kit's local folder. |
| `E_PROTECTED_METADATA`, `E_METADATA_UNSUPPORTED` | See `error.path` and `metadataReason`; on macOS, list with `xattr "<path>"`. |
| `E_RECOVERY_UNCERTAIN` | Run `agentdevkit recovery --json` before retrying. |
| `E_RECOVERY_BUSY` | Another operation wrote to the journal; wait and run `recovery --json`. |
| `E_RECOVERY_LIMIT` | The journal is full; keep history and backups and [open an issue][issues]. |
| `E_MCP_CONFIG` | Review the JSON and the fields of the MCP manifest or of the `--from` file. |
| `E_MCP_EXISTS` | The ID already exists; use `mcp set <id>` to replace it. |
| `E_MCP_MISSING` | Check the ID with `mcp list`. |
| `E_MCP_STATE` | Review `.pbai4devs/mcp/managed.local.json`; the local record is invalid. |
| `E_CONFIG_PARSE`, `E_LEGACY_PATH` | Fix the legacy configuration named in the error before `update`. |
| `E_OPERATION` | Failure without its own code; run `recovery --json` and `doctor`. |

## Copilot migration notice in VS Code

Older AgentDevKit versions generated commands as `.prompt.md` files in
`.github/prompts/`. The VS Code Copilot harness offers to migrate those
files to skills. Update the kit from the project root to regenerate the
commands as `.github/skills/<name>/SKILL.md` in the workspace.

```console
npx @pathbit/agentdevkit@latest update --dry-run
npx @pathbit/agentdevkit@latest update
npx @pathbit/agentdevkit@latest sync --check
```

The update removes legacy prompts whose ownership is verified and keeps your own
or edited ones. If the diagnosis lists `legacy-copilot-prompt-preserved`, review
the reported paths before moving those files. Reopen the Copilot session and
test `/diagnosticar` or another installed command. To keep the mirrors out of
Git, use the [Copilot exclusion rules][copilot-ignore] in the project
`.gitignore`. Keep the backup of any earlier VS Code attempt.
[VS Code migration guide](https://code.visualstudio.com/docs/agent-customization/migrate-customizations#convert-prompt-files-to-skills)

## Resume after an interruption

Check the project log and check the generation, ID, phase and expected backup
path. `claim` can exist before the backup is complete.

```console
agentdevkit recovery --target "./meu projeto" --json
```

While the journal is pending or invalid, the kit blocks installation, update,
synchronization, change of configuration, and execution of tools. `doctor`
informs the limitation of the diagnosis. `next`, `agents` e `lang` you can
consult the readable information. `--dry-run` or `sync --check` inconclusive
returns output code 1 and `planStatus: "inconclusive"`.

1. Stop the processes you write in the project. Keep a copy or checkpoint of the
   current files, including state and files already prepared in Git.
2. Compare the manifest and available copies with the creations, removals, files
   and migrations observed in the project. Decide which changes to save and
   check the relevant permissions.
3. Please refer to the journal again. If the operation is pending and the
   revision is completed, replace the markers below by the generation and ID
   reported in that query and register the decision.

   ```text
   agentdevkit recovery resolve <geração> <id> --target "./meu projeto" --json
   ```

4. Run `doctor` and check out a new plan with `--dry-run` before applying
   changes. The resolution records the decision in the journal and preserves
   public files and backups. An invalid diary requires review of its evidence
   and blocks this resolution.

The `recovery.backup` field gives the snapshot folder of the pending operation:
`manifest.json` maps paths and planned actions to the numbered copies in
`blobs/`. The folder may not exist yet; check the available material before
comparing. The journal layout, its limits and what each platform confirms are in
[guarantees and limits](../../maintainers/limits.md) (in Portuguese).

## Conflicts and backups

Simulate before replacing an own change:

```console
agentdevkit update --target "./meu projeto" --dry-run --json
```

Compare each `conflicts` with what you want to keep. Edit the source in
`.pbai4devs/`, not the notes generated when you are customizing a resource.
`sync` to update your leads. `update` reapplys the resources of the package
invoked and may conflict with this customization.

The `preserved` field gives the observed reason. `claude-metadata-unverified`
asks you to review the reference and its metadata; it does not prove ownership
or that the rule is active. It can appear when you re-enable Claude, because
some rules are kept when the client is deselected: check with
`agents add claude --dry-run --json` and compare with the sources in the hub.
`existing-reference-satisfied` marks an identical reference that the kit still
does not adopt. For legacy rules in `.claude/rules/`, compare the content and
the activation scope with the reported source and check whether the file has
staged content in the index before deciding.
[Claude rule scope](resources.md#synchronize-and-check)

```console
git ls-files --stage -- ".claude/rules/caminho/RULE.md"
git --no-optional-locks diff --cached -- ".claude/rules/caminho/RULE.md"
git --no-optional-locks diff -- ".claude/rules/caminho/RULE.md"
```

Replace the path with the reported conflict; the queries do not change the
index. Do not remove or edit the reference based on the hash alone: decide with
the people responsible for the project and repeat `update --dry-run --json`.

`--force` does not replace own files or changed blocks. Solve the conflict by
preserving the content you want to maintain and recheck the plan. The installer
can also create a copy of the preexisting files with their original paths. When
present in the successful response, the field `backup` informs the location of
this copy of the project. For example,

```text
.pbai4devs/.local/agentdevkit/backups/<identificador>/
```

The internal layout repeats the original paths. To recover:

1. Stop editing and make a copy of the project or checkpoint on Git.
2. Compare the backup files with the current ones in the editor.
3. Restore only the desired files, preserving later editions; also check the
   applicable permissions and ACLs.
4. Run `doctor` and review the new plan before applying any correction.

There is no `undo` command. Copying the whole backup does not remove files that
the operation created; a full rollback requires checking the plan and the Git
diff. After a failure, compare before restoring: the reported paths may hold a
partial copy. Backups are local, may contain private data and may show up in
Git; check the ignore rules before using `git add`. They do not replace version
control.

Do not let another process write to the backup folder during `init`, `update` or
`sync`: there is a
[known failure without a complete fix yet](../../maintainers/limits.md#falha-pendente-escritor-concorrente-na-pasta-de-backup)
(in Portuguese).

What each system preserves of ACLs and extended attributes, and when a change is
blocked, is in
[guarantees and limits](../../maintainers/limits.md#acls-e-atributos-estendidos)
(in Portuguese).

If planning, application or a tool fails after a possible change, interrupt
other operations and preserve files and backups until you review the status. See
`recovery` to know if an operation has booked the diary. The pending persists
between calls from CLI. Planning or tool failures may also require revision when
there was no reservation.

A failure can leave a temporary file in the operation stage or a folder in the
system temporary directory, with copies of project files. Check the reported
path and its content before removing it. Avoid editing the same paths during
installation or synchronization and review the result before resuming work.

## Inconsistent status or notes

Whether the installation still uses `.pbai4devs/estado`, execute `agentdevkit
update` to migrate data and update scripts together. `estado` e `state` coexist,
compare and preserve the two folders before solving the conflict; the kit does
not choose or overwrite one of them automatically. If the configuration points
to paths within the old folder, update these paths to `.pbai4devs/state` The kit
does not rewrite the project decisions.

`missing`, `modified` e `outdated` ed `issues` indicate missing file, altered
content, or pending derivation. `sync --check` to inspect; if the origin changes
are intentional, execute `sync` And check again.

`removed-file-unverified` in `doctor` or `sync --check` means a removal record
in `derived.json` has no entry in the installed state; it may be legitimate
history. Keep the state and the reported file and review the source before
updating; do not adjust hashes to hide the warning. `E_MIGRATION_REVIEW` stops
planning when a removal record matches the installed state, the target is
missing and would be recreated by the migration: keep the state and the target,
if it exists, and review both; do not delete the record to get around the error.

If `.pbai4devs/state/agentdevkit.json` is invalid, recover a local backup
consistent with the corresponding files. Personal status is not versioned. Do
not invent hashes or delete the state to hide conflicts; ask the agent to
compare the sources and plan the repair with `init`/`sync`.

Human entry files receive a delimited kit block. Edit outside the
`BEGIN AGENTDEVKIT` and `END AGENTDEVKIT` markers and do not change state
hashes; a modified block needs review, even with `--force`. Pre-existing human
links are kept without following them, and `preserved` in the JSON lists the
paths kept under project control. Do not turn the hub or already managed paths
into links. In the `sincronizar-agentes` script, `--force` repairs managed
conflicts with a backup; the CLI blocks ownership conflicts even with `--force`.
To keep the installation and its client selection, prefer the CLI.

## Download, platform or failing tool

Check out the default destination and a possible scope mapping:

```console
npm config get registry
npm config get @pathbit:registry
```

A value of `@pathbit:registry` prevails over `npx --registry=...`. If this
mapping was created only for an old installation, remove **only this key** from
the file that defined it. In the user file:

```console
npm config delete @pathbit:registry --location=user
```

If the key is in `.npmrc` project or environment variables, review at this
location; the command above does not change these settings. Preserve mappings
required by other dependencies and never delete the `.npmrc` whole. Without a
scope mapping, choose the registry per run, for example
`npx --registry=https://registry.npmjs.org @pathbit/agentdevkit init`.

Public npm does not require login to download the kit. In GitHub Packages, use a
classic token with `read:packages` e o [specific login][github-install] (in
Portuguese). Publishing versions requires additional permissions; login to
GitHub CLI (`gh`) does not automatically configure npm authentication.

Check access to GitHub, the npm registry and `nodejs.org`, depending on the
step. Keep certificate and hash verification on, fix proxy, network or OS
dependencies and retry; do not switch to a binary for another architecture. The
Node.js rule is in the [prerequisites](prerequisites.md). `tools setup` reuses
healthy installations; "not applicable" in a general selection does not mean
"installed", and setup does not download browsers, grant desktop permissions or
start applications. See [tools][tools].

A lock indicates installation in progress or interrupted. Wait for active
operation. If the process is finished, try `agentdevkit tools unlock <nome>`;
only a local lock with PID proven dead is removed. Do not delete active or
indeterminate locks to force two installations at the same time.

## External process still running

AgentDevKit does not schedule sessions, opens the calculator or initiates loops
on its own. An explicit execution of the tool can open the requested
application. If something continues to run, identify the session, editor task,
extension or process that started it and stop it by the responsible interface.
Delete only logs does not interrupt a process that keeps recording.

## Kit files showing up in Git

Client folders and outputs like `.opencode/opencode-loop`, `.playwright*`,
caches and reports should not be versioned. Check with `git status` and `git
check-ignore -v
<caminho>`. If a file was already tracked, add an ignore not the
automatically removes from Git; review the index removal without deleting data.

The hub `.gitignore` does not control sibling folders: check visibility with
`git check-ignore -v` and adjust the project rules. `shared-ignore-legacy` means
an old marker remains in `info/exclude`; if `update --dry-run --json` plans the
migration, run `update`, and the result tells you where the original copy is. If
the block is shared or uncertain, check the rules in each worktree before
adjusting. `artifact-coverage-unverified` and `artifact-unprotected` are
warnings: they report unproven coverage or visible artifacts and do not block
the check on their own. The exception diagnosis follows the queried worktree; a
worktree registered inside another one is checked when you run the command in
it.

To investigate without changing the rules, see the paths and, in each worktree,
a file chosen to check:

```bash
git -C "<projeto>" rev-parse --git-path info/exclude
git -C "<projeto>" worktree list --porcelain
git -C "<worktree>" check-ignore -v --no-index -- "<caminho>"
```

A rule initiated by `!` It's an exception. `check-ignore` returns 1; operational
errors should be investigated separately. `--no-index` query rules even for
tracked files and does not inform if the file is in the index. Review the
content and effects before deciding any manual change.

With `E_GIT_ENV`, an environment variable redirects the Git repository or index.
Review `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` and `GIT_INDEX_FILE` in the
session and run again without the redirections. If sync cannot query an ancestor
Git, check the root Git discovers with
`git -C "<project>" rev-parse --show-toplevel`; a mount on another file system
can interrupt that discovery; confirm which repository and index belong to the
project before changing the Git environment.

`E_NESTED_GIT` means a path to change or the backup area crosses another Git
repository; a submodule that is not initialized yet can also block the operation
through the external index. Check the project, the submodule and their indexes
before choosing another destination; an independent submodule outside the
affected paths does not need to be removed. On Windows, `E_STAGED` can appear
for files that look independent: review the index before trying again. The
limits of these checks are in
[guarantees and limits](../../maintainers/limits.md#fronteiras-git) (in
Portuguese).

For help, include SO/arquitetura, versions of Node/npm/AgentDevKit, command
executed, output code and relevant part of JSONUse the [Project issues][issues]
or return to [Contents](../README.md).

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
