---
description: Verifiable changes in each version of AgentDevKit.
---

# Changelog

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## 0.1.2

- Each of the 11 agents now defines its role and Claude tool limits in
  `AGENT.md`. Claude receives the role directly. Project overrides in
  `claude.yaml` still take precedence.
- The environment diagnosis counts configured project hooks by event without
  executing hooks or printing commands. Check activation in Claude Code.
- The project matrix now distinguishes Copilot commands from skills with
  matching names and checks that commands require manual invocation.
- CI splits the Windows client checks and rebuilds the package after the
  required checks pass, including on a partial retry.

## 0.1.1

This maintenance release keeps the CLI and shared kit unchanged.

- Automatic tagging now reads CI jobs in smaller batches and retries failed
  requests before deciding whether to publish a package.
- Documentation checks now handle multiline HTML comments and quoted
  attributes in headings.
- Tests verify that macOS retains protected files during upgrades and run
  each Git preservation scenario in its own temporary project.

## 0.1.0

The kit is now English first: folder, agent, command, skill and rule names,
script messages and documents are in English. CLI messages and documents are
also available in Brazilian Portuguese and Spanish. This release includes what
had been prepared as 0.0.46, which was never published.

### Before you upgrade

- **Language.** New installations start in English; pass `--lang pt` or
  `--lang es` for another language. An existing installation keeps its language.
- **Old names stop working.** There are no aliases: `/proximos-passos` is now
  `/next-steps`. Update your own documents and automation with the
  [tables of old and new names](#old-and-new-names).
- **Upgrade every user of a project together.** 0.0.45 cannot read a project
  that 0.1.0 installed or updated (`E_STATE`, or `E_SOURCE_LOCK` on a clone).
  After pulling a committed update, run `sync` with 0.1.0.
- **Clone without state.** Git ignores `.pbai4devs/state/agentdevkit.json`. In
  a project without `.pbai4devs/source-lock.json`, `init` and `update` stop with
  `E_EARLIER_STATE` and change nothing, and so does `sync` without
  `.pbai4devs/project.json`. Copy the state file from the computer where the kit
  was installed, or run `npx @pathbit/agentdevkit@0.0.45 init` with the same
  `--agents` and `--lang` in an empty folder and copy its state file. Then run
  `update --dry-run` and `update`.

### What `update` does with an earlier installation

- Replaces the kit files you did not edit.
- Moves a resource you edited, with its folder, to the new name after a backup.
  Only its `name` field and links to renamed paths change. A new name that is
  already taken is reported as a conflict.
- Removes agent files under old names when it can prove the kit wrote them, also
  committed ones and those of a clone with no record of them. It keeps the
  others and lists them in `keptMirrors`. Only `update` reports them.
- Rewrites links in the Markdown of the hub that point to renamed paths,
  including your rules and links to a renamed folder.
- Keeps an existing `state/configuracao/ESTADO.md`. New installations use
  `state/configuration/STATE.md`. Old front matter keys and statuses in your
  documents are still read.
- Writes `mirrors.conf` in place of `espelhos.conf` and adds it to the kit block
  of `.pbai4devs/.gitignore`.

### Known limits of the upgrade

- **Tracked `.claude/rules/git/RULE.md`** from an early release: in a project
  without `.pbai4devs/project.json`, `update` stops; with it, `doctor` and
  `sync --check` exit with 1. Delete the file with `git rm`, commit, and run
  `update` again. `git rm --cached` is not enough for a project with
  `project.json`.
- **Edited kit scripts** keep their old code and can give wrong results without
  an error. `update` lists them in `keptScripts`. Move your copy out of the
  project, run `update`, and apply your change again.
- **Edited Claude pointer of a renamed rule** in `.claude/rules/`: without
  `project.json`, `update` stops until you move the file out; with it, the file
  is kept.
- **Hand-edited tool script** (`.pbai4devs/tools/<name>/SCRIPT.mjs`): `update`
  stops with `E_OPERATION`. Move the file out and run `update` again.

### What changed

- New commands `mcp list`, `mcp add`, `mcp set` and `mcp remove`, and
  synchronization of MCP servers.
- Kit scripts report English keys and values in JSON; adjust anything that
  parses them. The script flags are now `--execute`, `--preparation` and
  `--target-branch`; `--executar`, `--preparacao` and `--destino` still work.
- `review-delivery` also reads specs in Spanish.
- When the state cannot be read, messages use the language of the installation.
- In OpenCode, `reviewer`, `architect` and `planner` can only read, search and
  use skills. `validator`, `security-auditor`, `qa-engineer` and
  `performance-analyst` ask for approval for other tools.
- `doctor`, `sync --check` and the `sync-agents --check` script no longer fail
  in a folder without Git. `sync --check` lists the paths that would change.
- `--json` no longer returns `untrackedPaths`, `localIgnore.edits` or
  `localIgnore.missing`, which were always empty.
- `--version` prints one line. `--purpose` is optional. An invalid `tools` call
  exits with 2 and `E_ARGS`.
- A moved or copied project accepts commands again, with a warning. A folder
  with only `.pbai4devs/project.json` can be installed with `init`.
- Kit script tests are no longer installed in projects. `update` removes the
  earlier ones, except from a `tests/` folder holding a file of yours or an
  edited one. The `test-browser` examples moved from `tests/` to `assets/`.
- Fixes: selecting Claude again after removing it, the missing hub `.gitignore`
  in versioned projects, the language of the managed block and of suggested
  commands, output closed early (`EPIPE`), and the `init` hint in a folder
  without the kit. The inspector lists folders deeper than six levels in
  `scan.depthLimited`.
- The npm package no longer includes `docs/`. `npm run build` works with npm 12.
- Guides are shorter, and `INSTRUCTIONS.md` uses tables.
- `AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS` changes the 60 s limit of the
  synchronization check.

### Old and new names

Names that did not change, such as the `git-*` skills, are not listed. The
Copilot skills named `command-<name>` follow the command names.

#### Agents

| Before | Now | Before | Now |
| --- | --- | --- | --- |
| `analista-performance` | `performance-analyst` | `especialista-frontend` | `frontend-specialist` |
| `arquiteto` | `architect` | `implementador` | `implementer` |
| `auditor-seguranca` | `security-auditor` | `planejador` | `planner` |
| `documentador` | `documenter` | `revisor` | `reviewer` |
| `engenheiro-qa` | `qa-engineer` | `validador` | `validator` |
| `especialista-backend` | `backend-specialist` | | |

#### Commands

| Before | Now | Before | Now |
| --- | --- | --- | --- |
| `atualizar-documentacao` | `update-documentation` | `proximos-passos` | `next-steps` |
| `atualizar-ferramentas` | `update-tools` | `revisar-entrega` | `review-delivery` |
| `auditar-seguranca` | `audit-security` | `sincronizar` | `sync` |
| `diagnosticar` | `diagnose` | `status-roadmap` | `roadmap-status` |
| `documentar-legado` | `document-legacy` | `testar-navegador` | `test-browser` |
| `implementar-entrega` | `implement-delivery` | `validar-entrega` | `validate-delivery` |
| `instalar-ferramentas` | `install-tools` | `verificar-agentes` | `check-agents` |
| `planejar-entrega` | `plan-delivery` | `verificar-dependencias` | `check-dependencies` |
| `preparar-dev` | `prepare-dev` | `verificar-segredos` | `check-secrets` |
| `preparar-seguranca` | `prepare-security` | | |

#### Rules

| Before | Now | Before | Now |
| --- | --- | --- | --- |
| `ambiente-local` | `local-environment` | `proximos-passos` | `next-steps` |
| `documentacao` | `documentation` | `qualidade` | `quality` |
| `estrutura` | `structure` | `seguranca` | `security` |
| `execucao-local` | `local-execution` | | |

#### Skills

| Before | Now | Before | Now |
| --- | --- | --- | --- |
| `atualizar-documentacao` | `update-documentation` | `gerenciar-roadmap` | `manage-roadmap` |
| `avaliar-arquitetura` | `assess-architecture` | `implementar-backend` | `implement-backend` |
| `avaliar-performance` | `assess-performance` | `implementar-frontend` | `implement-frontend` |
| `configurar-projeto` | `configure-project` | `implementar-spec` | `implement-spec` |
| `corrigir-vulnerabilidade` | `fix-vulnerability` | `modelar-ameacas` | `model-threats` |
| `criar-agente` | `create-agent` | `planejar-qa` | `plan-qa` |
| `criar-comando` | `create-command` | `preparar-dev` | `prepare-dev` |
| `criar-design-doc` | `create-design-doc` | `preparar-ferramentas` | `prepare-tools` |
| `criar-prd` | `create-prd` | `proximos-passos` | `next-steps` |
| `criar-recurso` | `create-resource` | `revisar-autorizacao` | `review-authorization` |
| `criar-regra` | `create-rule` | `revisar-codigo` | `review-code` |
| `criar-skill` | `create-skill` | `revisar-seguranca` | `review-security` |
| `criar-spec` | `create-spec` | `sincronizar-agentes` | `sync-agents` |
| `criar-ux-ui` | `create-ux-ui` | `usar-skills-externas` | `use-external-skills` |
| `documentar-legado` | `document-legacy` | `validar-adversarial` | `validate-adversarially` |
| `executar-script` | `run-script` | `verificar-trabalho` | `verify-work` |

#### Skill category folders

| Before | Now | Before | Now |
| --- | --- | --- | --- |
| `arquitetura` | `architecture` | `projeto` | `project` |
| `desenvolvimento` | `development` | `qualidade` | `quality` |
| `produto` | `product` | `seguranca` | `security` |

#### Script folders

| Before | Now | Before | Now |
| --- | --- | --- | --- |
| `auditar-seguranca` | `audit-security` | `revisar-entrega` | `review-delivery` |
| `diagnosticar-ambiente` | `diagnose-environment` | `sincronizar-agentes` | `sync-agents` |
| `executar-script` | `run-script` | `testar-infraestrutura` | `test-infrastructure` |
| `gerenciar-skills-externas` | `manage-external-skills` | `testar-maturidade` | `test-maturity` |
| `inspecionar-projeto` | `inspect-project` | `testar-navegador` | `test-browser` |
| `preparar-ferramentas` | `prepare-tools` | `verificar-configuracao` | `check-configuration` |
| `reunir-contexto-spec` | `gather-spec-context` | `verificar-recursos` | `check-resources` |

#### Template folders

| Before | Now | Before | Now |
| --- | --- | --- | --- |
| `ambiente-local` | `local-environment` | `plano-implementacao` | `implementation-plan` |
| `comando` | `command` | `readme-pasta` | `folder-readme` |
| `configuracao` | `configuration` | `readme-projeto` | `project-readme` |
| `configuracao-raiz` | `root-config` | `revisao-entrega` | `delivery-review` |
| `contribuicao` | `contributing` | `revisao-seguranca` | `security-review` |
| `instrucoes-agentes` | `agent-instructions` | `seguranca` | `security` |
| `levantamento-legado` | `legacy-survey` | | |

#### Files in the hub

| Before | Now |
| --- | --- |
| `COMPATIBILIDADE.md` | `COMPATIBILITY.md` |
| `espelhos.conf` | `mirrors.conf` |
| `state/configuracao/ESTADO.md` | `state/configuration/STATE.md` |

## 0.0.45

- The ignore rules diagnosis is restricted to the selected worktree.
- Worktrees registered inside the project no longer cause blocks in the parent
  directory. On macOS and Linux, the diagnosis recognizes build exceptions with
  proven names in subprojects. Rules that could reopen local artifacts are still
  flagged.

## 0.0.44

- The update checks, in its own checkout, the links from commands to project
  documentation and scripts that are outside the hub.
- Direct sync converts the legacy Copilot command format into local skills. The
  diagnosis lists the preserved prompts that may keep the VS Code migration
  notice visible.
- On macOS, the cleanup of generated prompts accepts the provenance attribute
  set by the system. Files with other attributes remain subject to review.

## 0.0.43

- `init`, `sync`, and `update` no longer create `.agent-tests/`. The kit stores
  new journals and backups in `.pbai4devs/.local/` and still reads old journals.
- `.pbai4devs/project.json` lets you recreate the agent selection in a clean
  clone. `sync` uses the repository sources. `update` updates the kit sources
  with proven ownership and reapplies the project's selection.
- Copilot commands are now manually triggered skills in `.github/skills/`,
  inside the project.

## 0.0.42

- `init` and `update` on macOS accept the provenance that the system adds to a
  new file. The CLI still checks ACLs, flags, and attributes present in the
  source.

## 0.0.41

- The commands in the Portuguese, English, and Spanish READMEs use this version
  in the npmjs and GitHub Release examples.
- The publication checker accepts the npm 12 metadata response and checks the
  tarball against the integrity approved in CI.
- The documentation presents npmjs as the main path and explains the options for
  installing from GitHub.

## 0.0.40

- Integration CI and publishing run through the `main` branch.

## 0.0.39

- The installation assistant shows a checkable list of agents. Use
  `agents --select` to edit the selection in an interactive terminal.
- The quick start shows how to simulate the installation, select a client, and
  run the first query in new or existing projects.
- `next --intent run` points to reference files for choosing the team's command.
  The inventory recognizes more project shapes and guides preparation through
  Compose without running application commands.
- `init --local` ignores not yet tracked files in `.pbai4devs` with a rule in
  the hub itself. Updates and syncs keep the choice.
- CI tests the preservation of files and of the Git index in projects with
  several languages, documentation, empty folders, and monorepos.
- Canceling the assistant preserves the files and returns code 130. The menu
  stays visible when error output is redirected.
- Installation rejects a file in the destination path and detects whether
  another process replaced the directory since the operation's internal preview.
- The diagnosis accepts proven exceptions for build directories and still flags
  private files that may become visible in Git.

## 0.0.38

- The preview on macOS reports metadata blocks before applying the installation,
  update, or sync.

## 0.0.37

- Generates native ZCode subagents with explicit tools per role and preserves
  the project's own profiles when they occupy the same path.
- Distinguishes Copilot's project and personal resources, adjusts its ignore
  template, and excludes agent folders from application detection.
- Centralizes the guidance for migrating from Gemini CLI and fixes the examples
  of generated folders. Preserves the entries that Antigravity still uses.

## 0.0.36

- Removes Gemini CLI from the selection and from resource generation. On update,
  it removes references proven to be managed and preserves the project's own
  files. Antigravity still uses `GEMINI.md`.
- Asks which clients will use the kit and saves the choice per project. Without
  an explicit or saved selection, it prepares the shared structure. `agents add`
  and `agents remove` adjust the existing selection.
- Presents a feature matrix and gathers licenses and credits in the plugins
  guide. OpenSpec and dotcontext MCP are optional integrations.
- Organizes installation, sync, and CLI into modules with specific
  responsibilities. Keeps the entry points and the local state format.
- Trims the delivery, validation, sync, and tools skills. Commands and manuals
  concentrate procedures and case-by-case decisions.
- Reviews the first-use documentation and the maintenance reference to connect
  installation, configuration, validation, and update.

## 0.0.35

- First use identifies whether the team wants to configure agents, plan, run, or
  document an existing system.
- `document` gathers local evidence and generates a Markdown or JSON draft.
- The module-by-module documentation flow links sources, tests, and gaps to the
  documents the project already maintains.

## 0.0.34

- Guides the check in the terminal from installation to the project's next
  stage.
- Suggests a read-only plan when the sync needs review.
- Offers `next --integrations` before and after installation to find where to
  look up BMad, OpenSpec, GitHub Spec Kit, TLC, and Dotcontext.
- Explains on GitHub and npm when to use the kit and when to draw on references
  from another method, with examples for new and existing projects.

## 0.0.33

- Migrates old Claude references whose source and content are proven.
- Removes retired adapters from the default selection and cleans up their
  generated pointers. Antigravity uses `.agents` and Kimi uses `.kimi-code`.
- Migrates the known AgentDevKit 0.0.21 block in `.git/info/exclude` when there
  is a single worktree. Preserves the order of the active rules and records a
  local backup of the original file.
- Preserves local launchers and reuses the ones that already match the
  generator.

## 0.0.32

- Connects planning, implementation, validation, and review through acceptance
  criteria, with shorter instructions and entry points by intent.
- Reuses approved plans, respects the stack of the existing project, and tells
  you how to prepare the local destination for review evidence.
- Allows checking the kit installed through npm without depending on a global
  executable, and requires the synchronizer's native tests on Linux.
- Repeats the file protection check on Windows once when it exceeds the time
  limit. Explicit refusals still stop the operation.
- Validates installation and update with the local candidate package and audits
  the recovery receipts and the provenance of the project matrix.

## 0.0.31

- On Windows, selects a Node version with the fix for removal in Unicode paths.
  The minimum in the LTS 24 line is 24.13.1.
- Records installation and sync operations in a local journal. After a failure,
  it preserves the partial state, points to the previous backup, and requires
  review before resuming the changes.
- Prepares replacements in the operation's private stage and checks whether the
  volume allows publishing the files. Metadata checks include extended
  attributes on Linux and file permissions on Windows.
- The security review prioritizes fixes by exposure and impact, cites the
  evidence for each finding, and records pending checks.
- Checks the staged blobs of the file and of the Git attributes before accepting
  a managed reference that differs only by CRLF; it does not run local filters.
- Fixes the identification of projects without Git when local Git messages are
  translated; errors and interruptions still block the operation.
- Preserves existing Gemini commands with a block of unproven ownership and
  allows installing the other resources without adopting that file.
- Avoids repeating the reference when an existing Gemini prompt fully matches
  the generated one, preserving the file without claiming ownership.
- Keeps `{{args}}` consistent between the CLI and direct sync in shared Gemini
  commands, without duplicating the marker present in human text.

## 0.0.30 — 2026-11-14

- Improves Node and npm detection with preloads that write to the output,
  without changing `NODE_OPTIONS`; ambiguous responses block the download.
- Adds a reproducible matrix of new and existing projects, with snapshots per
  stage and results kept in temporary directories.

## 0.0.29 — 2026-11-14

- Offers `--raw` to separate the script output from the kit metadata, with the
  environment instrumentation limits documented.
- Clarifies the preservation of the index in the read-only queries of
  `git-commit`.

## 0.0.28 — 2026-11-14

- Chains runtime preparation, diagnosis, and execution through `--executar`,
  with a read-only plan and an option not to install the runtime.
- Rejects invalid targets before preparing the environment and recognizes the
  first compatible Node on the PATH; documents the output and isolation limits.

## 0.0.27 — 2026-11-14

- Clarifies that disabling optional locks does not guarantee that the bytes of
  the Git index are preserved, and advises stopping queries that have no proven
  safe method.
- Limits the guarantee of the query test to the fixture actually exercised.

## 0.0.26 — 2026-11-14

- Preserves the index bytes in the gate queries for the supported cases and
  refuses configurations it cannot check safely.
- Requires coverage and comparison of the staged files in `check-commit`; blocks
  unproven flags, names, modes, and transformations.
- Waits for the decision before editing documents with unresolved
  contradictions.

## 0.0.25 — 2026-11-14

- Checks the coverage and the reviewed content before a fast-forward merge;
  blocks situations the gate cannot prove.
- Clarifies validation at the source and stopping the merge when the gate fails.
- Expands the preservation proofs in existing projects and explains the limits
  of the `preserved` field. The generated example projects remain local.

## 0.0.24 — 2026-11-14

- Preserves existing catalogs, configuration, and blocks without proof of
  ownership, including when using `--force` or direct sync.
- Keeps the state consistent when the sync updates managed outputs.
- Adds tests for collisions, identical files, and Git index preservation.

## 0.0.23 — 2026-11-13

- Fixes the resolution of nonexistent destinations directly under the root.
- Accepts trusted temporary aliases on macOS and refuses destinations that cross
  human links, including those given by environment variables.
- Puts roadmap and spec before technical setup and adds a state check before
  implementation.
- Applies the check to the specialists too and advises Git queries that preserve
  the index bytes.

## 0.0.22 — 2026-11-13

- Codex skill discovery without duplication, with a safe alternative when the
  main route is obstructed.
- Sync and update reconcile the state without replacing human resources or
  metadata.
- Scripts recognize paths through aliases, and maturity examples use isolated
  outputs.
- Expanded tests for client combinations, existing projects, and Git
  preservation.

## 0.0.21 — 2026-11-13

- Automatic creation of the version tag after the CI matrix passes.
- Publishing triggered by the automation with protection against tag collisions.

## 0.0.20 — 2026-11-13

- Update of the agent-browser tool compatible with its current distribution.
- Guidance for looking up and recovering versions through the published tags.

## 0.0.19 — 2026-11-13

- Client folders are ignored locally by default, with project exceptions.
- The Git index and already tracked files stay intact.

## 0.0.18 — 2026-11-13

- Sync preserves own resources, collisions, and human changes.
- Cleanup of obsolete resources requires proof of ownership.
- Commands and effects on files, index, and backups documented.

## 0.0.17 — 2026-11-13

- The shared state folder is now called `.pbai4devs/state`.
- Existing installations migrate the data without changing the index or ignore.

## 0.0.16 — 2026-11-13

- Portable tests distributed across jobs for Windows and macOS.
- Improved subprocess diagnostics and CI waiting for releases.
- Instructions for recovering the artifact from the correct CI attempt.

## 0.0.15 — 2026-11-13

- Specialists and skills for architecture, backend, frontend, QA, and
  performance.
- Evidence-driven code review and adversarial validation.
- Delegation of independent tasks with clear responsibilities and limits.
- Preservation of existing files and configurations covered by integration.
- Reviewer read-only permissions compatible with OpenCode V2.
- Portable tests with limited concurrency and CLI failure diagnosis.

## 0.0.14 — 2026-11-12

- The root `.gitignore` belongs to the project and is not changed by the kit.
- Local exclusions live in Git, and conflicts are reported before installation.
- Projects without Git get guidance to enable the protection after `git init`.
- Ambiguous negation, old blocks, and tracked artifacts get a diagnosis.

## 0.0.13 — 2026-11-12

- Protection of agent caches even with generic negations in `.gitignore`.
- Compatibility matrix expanded to the seven requested public projects.
- Two reproducible examples with product, design, and three tested specs.

## 0.0.12 — 2026-11-12

- Existing entries and resources receive references in the kit's own blocks.
- Human text, metadata, and changes are preserved on updates.
- Gemini commands receive additions inside the TOML prompt.
- Mixed files are not removed from the index or ignored as if they were the
  kit's.
- Main README title: Pathbit AI - AgentDevKit.

## 0.0.11 — 2026-11-12

- Security skills included in installations, with guided review and fixing.
- Agents, commands, and rules connected in delivery and audit flows.
- Local Gitleaks, OSV-Scanner, and Opengrep, with reviewed versions and hashes.
- Offline audit and explicit database preparation, with no external analysis
  account.
- Redacted reports, real scanner tests, and preservation of own resources.
- Curation of tools and skills with documented licenses, sources, and limits.

## 0.0.10 — 2026-11-12

- Same package published to npm and GitHub Packages, with equal version and
  bytes.
- Installation through npx in both registries, with credentials isolated per
  destination.
- Prerequisite guides for Windows, macOS, and Linux, including Node/npm.
- README, wiki, and release notes with both installation paths.
- Diagnosis of old registry mappings without deleting configurations.

## 0.0.9 — 2026-11-12

- Human links and configurations preserved when installing agents.
- Collisions with your own native resources are not overwritten by the kit.
- Sync keeps human resources, including with `--force`.
- Preserved paths are reported without recording undue ownership.
- OSS matrix checks preexisting agents and independent sync.
- Inventory and documentation flow require reading and adding without replacing.
- Documentation exercises cover real projects and an empty project.

## 0.0.8 — 2026-11-11

- Preservation of human files that look like generated pointers.
- Ignore conflicts refused before writes, and rollback reviewed.
- Permissions kept when updating, backing up, and restoring files.
- Symbolic tool paths blocked before any external write.
- Tool arguments preserved after `--`; help without a valid project.
- Check of artifacts with their own names, nested files, and nested rules.

## 0.0.7 — 2026-11-11

- Test artifacts and temporary folders protected in existing projects.
- Local rules respect the project scope and the user's exceptions.
- Opt-in test on real clones, with pinned commits and file comparison.
- Explicit report of blocks caused by preexisting symbolic links.

## 0.0.6 — 2026-11-11

- npm metadata with PathBit authorship, keywords, and MIT license.
- Public README without frontmatter, with absolute links to GitHub.
- Canonical license installed in the hub, preserving the consumer's license.
- Check of the stable version, anonymous consumption, and router update.

## 0.0.5 — 2026-11-11

- Documentation organized into guides, product, and maintenance, with their own
  indexes.
- Installation and next steps use the named package on public npm, without
  login.
- Notes and guides point to the registry and its versions page.
- Publishing checks installation, diagnosis, and sync without authentication.
- Publishing prioritizes the `NPMJS_TOKEN` secret; without a token, it uses
  OIDC.

## 0.0.4 — 2026-11-11

- Code in `src/`, tests in `tests/`, and publishing in `scripts/release/`.
- Complete examples in `examples/generated/`, with a versioned guide and
  commands.
- Example preparation without depending on folders generated in the root.
- Example reports updated, without reusing old results.
- Quick development guide and npm automations for checking and packaging.
- Installation, update, and publishing compatibility kept.

## Distribution on GitHub Packages

- Single `@pathbit/agentdevkit` package installable from the registry with npx.
- Publishing of the checked artifact and resumption for existing tags.
- Documentation of authentication and package access.

## 0.0.3 — 2026-11-11

- Product sources, tests, and automations concentrated in `.pbai4devs`.
- Agent outputs and local preferences outside version control.
- Declarative client layouts and generated entries with human preservation.
- JavaScript bootstrap and npx usage kept, with no shell scripts of our own.
- CI split by responsibility and release reusing the approved artifact.

## 0.0.2 — 2026-11-11

- Persistent agent selection during installation and in the `agents` command.
- Installation and sync limited to the chosen clients and dependencies.
- Removal of cleared pointers while preserving your own files.
- Packages checked as CI artifacts and manual generation through Actions.
- Releases reuse the tested package, with checksum verification.
- Bug and improvement forms and a pull request template.
- Wiki organized by task: installation, CLI, flow, resources, and recovery.
- Guides for tools, tests, architecture, contributing, and releases.

## 0.0.1 — 2026-11-11

- Extraction of the shared sources into the AgentDevKit repository.
- `.pbai4devs` source with skills, rules, commands, templates, and tests.
- Initial documentation in Portuguese, with entries in English and Spanish.
- CLI to install, update, diagnose, and suggest next steps.
- Distribution tests to preserve projects and exclude local artifacts.

Validation results are kept in ignored reports and in CI, separate from this
record of delivered features.

[reading-en]: CHANGELOG.md
[reading-pt]: docs/pt-BR/CHANGELOG.md
[reading-es]: docs/es/CHANGELOG.md
