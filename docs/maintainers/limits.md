---
description: What AgentDevKit guarantees when it changes a project and the known limits, by topic.
---

# Guarantees and known limits

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Reference for investigating an edge case. The procedures are in
[troubleshooting](../guides/troubleshooting.md); here is what the kit
guarantees, what it does not guarantee, and what is still pending.

## Pending failure: concurrent writer in the backup folder

- **State:** complete fix pending.
- **What happens:** in a fixture, a process with access to the backup folder
  swapped an ancestor directory for a link during `sync` and caused a file to be
  created outside the project.
- **How to avoid it:** do not let another process write to the backup folder
  during `init`, `update`, or `sync`. Mode `0700` does not stop another process
  of the same user.
- **Related:** a concurrent edit after the content check can make `sync` report
  an altered backup as valid. Check the backup before recovering files.

## Recovery journal

- `recovery.backup` points to the snapshot folder of the pending operation.
  `manifest.json` lists paths, planned actions, observed types and modes for the
  numbered copies in `blobs/`. Planned absences are also in the manifest. The
  reported path may point to a folder that is still missing.
- In the operation folder, next to `snapshot/` and `stage/`, `root.json`
  identifies the existing ancestor and the root components that were missing at
  the start.
- When the project already exists on first use, the journal is in
  `.pbai4devs/.local/agentdevkit/recovery/`. The kit still reads existing
  journals in `.agent-tests/agentdevkit/recovery/`.
- For a project that does not exist yet, the kit creates the reservation in the
  nearest existing ancestor, in an `.agentdevkit-recovery-<hash>` folder, and
  keeps looking it up there after the project is created. If the ancestor belongs
  to another Git repository, check that repository's ignore rules before
  preparing a commit: the backup may contain the previous content of project
  files.
- `E_RECOVERY_UNCERTAIN` when writing the final receipt: an intact `done` receipt
  may be visible when the later directory sync failed. The next reservation
  checks the receipt bytes and requests the platform's available sync again. On
  Windows, the confirmation covers the file; the permanence of the directory
  entry after power loss remains unproven.
- The journal allows up to 4,000 records and 1 MiB of record content.
  `E_RECOVERY_LIMIT` indicates that the remaining space cannot hold a complete
  operation. A maintenance procedure to resume writes at that limit is still
  missing.
- Record publishing uses hardlinks on the same volume. If the volume does not
  support them, the operation fails and the existing files are preserved.

## Backups

- On POSIX, the installer creates each backup root with restricted access and
  preserves the mode of the copied files. If the file system reports broad
  permissions for the new folder, the operation fails with `E_BACKUP` before the
  copy.
- On macOS, before copying data to a new backup, the application refuses the
  folder if it has a listed ACL or if the query fails. This check does not prove
  privacy against concurrent changes or on other systems.
- ACLs, privileged access, concurrent folder swaps, and Windows require their own
  check: do not assume secrecy from POSIX bits alone.
- After a failure, the paths reported for review may include a partial copy, a
  missing path, or data from another source. Their presence does not prove that
  the backup is complete or intact.

## ACLs and extended attributes

- Updates use the platform's native copy to preserve the supported metadata;
  failures detected during the copy stop the publication.
- macOS: readable ACLs and xattrs are kept. ACLs that deny writing, protection
  flags, metadata that fails to read, or inconclusive queries block the change.
  The check does not cover directory ACLs or every filesystem.
- macOS: removing a file with extended attributes may return
  `E_PROTECTED_METADATA` with `metadataReason: xattr-present`. On macOS ARM, the
  block was reproduced when updating from 0.0.36 to 0.0.37 and in
  `agents remove` after a fresh 0.0.37 installation; the generated files had the
  `com.apple.provenance` attribute. Preserve the files and the attributes during
  review.
- macOS: outside the update with native copy, the application refuses files with
  a listed ACL (`acl-present`) or with an inconclusive query (`acl-unverified`);
  the plan reports these blocks on the affected files. The protection does not
  cover concurrent changes after the query.
- Linux: the copy asks `cp` to preserve xattrs, and the checker compares the
  attributes when `getfattr` is available. Without that tool, the copy may
  proceed with a warning, but preservation was not checked independently.
- NTFS: the update opens the original file with exclusive access, checks the
  identities and hashes of the original and of the proposal, and writes to the
  main stream. The file keeps identity, DACL, and alternate streams. An
  interruption during the write may leave partial content: check the journal and
  compare the destination with the backup before resuming work.
- Removals, directories, simultaneous changes, and ACLs on Windows have their own
  limits: keep a checked backup of important data before recovering files.

## Temporary stage and publishing

- If planning finds an uncertain path in the temporary stage, the kit may keep
  and report the whole folder in the system temporary directory. It may contain
  copies of project files, and a path reported as uncertain may no longer exist.
  Secrecy depends on the environment's permissions and ACLs.
- A failure during application or `sync`, before or after the attempt to publish,
  may leave a temporary file in the operation's private stage.
- When planning the stage fails and the attempt to remove it also fails,
  `planInstallation` preserves the chain of the main failure in `cause` and makes
  the cleanup failure available in `cleanupError`, a non-enumerable property.
  This value may contain sensitive messages and paths: inspect it only locally.
  The CLI JSON output reports the cleanup failure with a fixed message. When the
  final removal is the only failure, its value is in `cause`.
- Replacement requires that the stage and the destination allow the same
  publishing operation. If the system refuses the replacement across mounts with
  `EXDEV`, preserve the backup and check the journal before trying again.
- On macOS, `/tmp` and `/var/folders` are accepted when they are the expected
  system aliases. Destinations that cross human links are still refused,
  including when pointed to by `TMPDIR`, `TEMP`, or `TMP`.

## Git boundaries

- `sync` chooses the full backup name before checking the index, so that an
  unrelated sibling submodule can coexist with it. The installer may still refuse
  submodules inside the backups folder as a precaution.
- `--check` does not reserve the name that will be used in another run.
- If the boundary with another repository appears during the operation, it may
  stop partially applied and preserve the reported paths, without reverting what
  was already done.
- An index with names that cannot be decoded as UTF-8 may prevent the operation
  as a precaution, even when the problematic path is unrelated.
- On Windows, NTFS short names may point to different names. When the identity of
  staged paths cannot be checked, the kit may report `E_STAGED` even for
  apparently independent files. Remote file systems may have their own aliases
  that this check does not identify in every case.

## Concurrency

- The checks are not atomic with other changes in the file system. Checking and
  removing or restoring a file are separate operations: a concurrent edit exactly
  in that interval can still be lost.
- Before applying changes, the installer refuses files with multiple detected
  hardlinks or whose count cannot be checked. The count is checked again before
  writing, which does not eliminate concurrent changes between the check and the
  operation. The plan reports these blocks; a later change requires a new check.
- After a failure, recovery tries to preserve and report paths whose identity
  could not be proven. The number of tracked identities is limited; under
  descriptor pressure, other changes may also be preserved. With a very low
  descriptor limit, such as 32, the operation may fail: review the reported paths
  and raise the limit.

## State and removal records

- `removed-file-unverified`: a removal record in `derived.json` has no entry in
  the installed state. If the entry exists with a different hash, the state is
  invalid and the CLI returns `E_STATE`. The direct synchronizer also warns.
- If planning fails after reading, `sync --check` indicates that the observation
  was made before the failure; errors before reading may still hide it.
- The kit keeps unknown records and blocks changes to the target identified by
  the same spelling, including with `--force`. Alias comparison and automatic
  reconciliation of the migration are not complete yet.
- `E_MIGRATION_REVIEW`: automatic migration of the case where the removal record
  matches the state, the target is missing, and it would be recreated is not
  available yet.

## Human files, blocks, and links

- Entry names with different case are reused when there is a single option.
  Configurations that are not instructions are not merged arbitrarily.
- Native human resources are preserved, including with `--force` and names equal
  to the kit's. Review of unknown files is still necessary, including with
  `--force`.
- An example with a possible link to the source may trigger a conservative
  warning: the detection does not interpret every Markdown construct or assign
  ownership to the file.
- Mixed files do not come to belong to the kit. Their visibility to Git depends
  on the rule applied to the client folder.
- `preserved` lists own paths found during planning or in collisions, without
  inventorying routes that were not examined, such as an unused fallback. An
  unsupported format or an altered block is reported.
- Preserving links does not authorize replacing managed files with links. Links
  in paths already belonging to the kit, in the hub, in the state, or in tools
  remain subject to the security refusal.
- If a resource is removed, only its proven block is removed; the human text
  stays.
- Destinations inside `.git`, `node_modules`, or `.pbai4devs` are refused,
  including with uppercase and lowercase variations.

## Legacy Claude rules

- When updating an old installation with Claude rules, the CLI may preserve the
  rules and refuse the operation because of unchecked scope or metadata,
  including with `--force`. Review the listed files, their sources and
  dependencies; do not delete the rules to get around the refusal.
- A recorded hash does not prove the current metadata or that the rule is really
  active in the client. A preserved rule may remain globally active.
- In the migration from 0.0.21, the kit updates global Claude references with a
  proven source. The old Git reference is removed only when the exact content is
  proven and the path is outside the index.
- An existing Markdown reference, fully identical to the generated one and with
  no previous record, is preserved and can satisfy discovery without being
  adopted. Historical removal records follow the previous policy and require
  review.

## Clients: formats and observed behavior

Complements [compatibility][compat], which is the text read by the agents: here
are the version history, the test reports, and the details per client.
The path patterns and the sources for each client are in `formats` and
`sources`, in [ADAPTERS.json][adapters].

- **Entries.** `GEMINI.md` imports `AGENTS.md`; `CLAUDE.md` points to that same
  guide.
- **Recursion.** The kit keeps the layout each vendor documents and does not
  presume recursion in agents or commands when there is only documentation for
  direct files. MiniMax, Copilot CLI/SDK, and DeepSeek use immediate children;
  ZCode requires flat skills in plugins.
- **Codex.** With only Codex selected, `.agents` receives just the skills.
  If that route is obstructed, the skill uses `.codex/skills`, recognized by the
  Codex 0.171.0 loader. A preserved route does not receive new pointers: in Zod,
  `.codex/skills` still points to the project skills and Codex receives the kit
  in `.agents/skills`. When the main route comes back, obsolete alternative
  pointers are removed only with proven ownership; with both routes obstructed,
  the operation reports the conflict without replacing them. The Markdown
  profiles in `.codex/agents` are for reference.
  [Loader][codex-roots] · [Subagents][codex-agents]
- **Claude.** The client documents skills at the `skills/name` level and
  recursive discovery in `.claude/agents/`; the kit uses flat agents. Only
  `paths` scopes a rule in `.claude/rules`; references without that field enter
  the initial context. Version `0.0.21` generated conditional pointers without
  `paths`; with them, a session loaded `manual`, `model_decision`, and `glob`
  rules at startup. Today sync generates global rules only for `always_on` and
  requires explicit and valid `paths` for `glob`. Unproven legacy references are
  preserved and require review. Migration and concurrent recovery still need full
  validation on the supported platforms. [Memory][claude-memory] ·
  [Subagents][claude-agents] · [Repeated names][claude-skills]
- **Cursor.** In the published version `0.0.21`, the Git rule uses
  `alwaysApply: true`, although the source indicates a decision by relevance;
  according to the [Cursor rules][cursor-rules], this applies it in every
  session. Later versions align the metadata; check the installed version before
  trusting the intended scope.
- **Copilot, folders.** Project resources are in `.github/skills/`,
  `.github/agents/`, and `.github/instructions/`; the instructions entry is
  `AGENTS.md` or `.github/copilot-instructions.md`. The CLI configuration for the
  project is in `.github/copilot/`, in the local checkout; the personal one is in
  `~/.copilot/` or in the directory given by `COPILOT_HOME`. The `copilot`
  selection records `.vscode` for diagnosis, without creating the folder.
  [Skills][cp-skills] · [CLI configuration][cp-config] ·
  [Instructions][cp-instructions]
- **Copilot, rules.** `always_on` uses `applyTo: '**'` and `glob` keeps the
  rule's pattern. In the npm packages `0.0.21` and `0.0.30`, rules generated
  without client YAML use `applyTo: '**'` whatever the `trigger`: a manual or
  glob rule may reach a wider scope than intended; update the kit and check the
  generated metadata. In a local test, instructions without `applyTo` also
  entered the initial context. Copilot CLI does not expand `@` references inside
  `*.instructions.md`, and inclusion through `@` is documented for
  [specific instruction files][cp-at], not for every agent file. In one trial,
  the client announced contextual discovery for a glob file, with no observed
  read of the source; in another session, it read the source. The behavior is not
  guaranteed in every session.
- **Copilot with Claude.** Copilot CLI may receive equivalent references from
  `.claude/rules` and from `.github/instructions`; instruction support varies
  among [Copilot environments][cp-support]. In a local test with Copilot CLI
  `1.0.109`, manual and glob `.claude/rules` references also entered the initial
  context. The metadata on the Copilot route does not restrict references coming
  from other clients.
- **Copilot, prompts.** `.prompt.md` files belong to the VS Code Local harness,
  announced for removal in February 2027.
- **OpenCode.** New profiles use V2-format `permissions`, with actions such as
  `shell` and `edit`; the previous reviewer keeps the legacy format. Profiles
  that do not edit sources start from a `*` rule, because MCP tools and
  automations also write: without a terminal it denies; with a terminal, it asks
  for approval. This also applies to reading outside the project.
  Check the [permissions migration][opencode-permissions] in the version used.
  Terminal permission does not isolate paths: the profile and the scripts remain
  responsible for respecting the authorized scope.
- **Antigravity.** The client searches one level by default. The
  `.agents/skills.json`, `rules.json`, and `agents.json` files register each
  reference, and the synchronizer updates them when creating, moving, or removing
  resources; they are not the indexes of the same name in `.pbai4devs`. Commands
  stay as references. The client reads `AGENTS.md` and `GEMINI.md` in the project
  and uses `~/.gemini/config/` for personal preferences; teams can configure
  personal folders with `.gemini/config.json` in the project. Gemini CLI left the
  selection in `0.0.36`. [Discovery][antigravity] ·
  [Gemini CLI transition][gemini-transition]
- **ZCode.** Each kit profile declares the tools its role uses.
  [Subagents][zcode-agents]
- **Kimi.** The client also accepts `.agents`. Commands require plugin
  configuration. [Agents][kimi-agents]

[Back to maintenance](README.md)

[compat]: ../../.pbai4devs/COMPATIBILITY.md
[adapters]: ../../.pbai4devs/templates/clients/ADAPTERS.json
[codex-roots]: https://github.com/openai/codex/blob/rust-v0.171.0/codex-rs/ext/skills/src/host_roots.rs#L127-L164
[codex-agents]: https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents
[claude-memory]: https://code.claude.com/docs/en/memory
[claude-agents]: https://code.claude.com/docs/en/sub-agents#choose-the-subagent-scope
[claude-skills]: https://code.claude.com/docs/en/skills#resolve-skills-that-share-a-name
[cursor-rules]: https://cursor.com/docs/rules
[cp-skills]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills
[cp-config]: https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference
[cp-instructions]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions
[cp-at]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions#referencing-other-files
[cp-support]: https://docs.github.com/en/copilot/reference/custom-instructions-support
[opencode-permissions]: https://opencode.ai/docs/permissions/
[antigravity]: https://antigravity.google/docs/customization-discovery
[gemini-transition]: https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/
[zcode-agents]: https://zcode.z.ai/en/docs/subagents#configuration-scope
[kimi-agents]: https://moonshotai.github.io/kimi-code/en/customization/agents.html

[reading-en]: limits.md
[reading-pt]: ../pt-BR/maintainers/limits.md
[reading-es]: ../es/maintainers/limits.md
