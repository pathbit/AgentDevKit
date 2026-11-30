---
description: "Verifiable changes by AgentDevKit version."
language: en
---

# Changelog

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

## 0.0.45

- Ignore-rule diagnostics are scoped to the selected worktree.
- Registered worktrees inside a project no longer report blockers in the
  parent checkout. On macOS and Linux, diagnostics recognize build
  exceptions in subprojects when their names can be verified. Rules that
  can expose local artifacts are still reported.

## 0.0.44

- Updates validate command links to project documentation and scripts
  outside the hub against the project checkout.
- Direct sync converts the legacy Copilot command layout to local skills.
  Diagnostics list the preserved prompts that can keep the VS Code
  migration notice visible.
- On macOS, cleanup of generated prompts accepts the system-assigned
  provenance attribute. Files with other extended attributes still
  require review.

## 0.0.43

- `init`, `sync` and `update` no longer create `.agent-tests/`. The kit stores
  new journals and backups in `.pbai4devs/.local/` and still reads older journals.
- `.pbai4devs/project.json` lets a fresh clone recreate the selected clients.
  `sync` uses the repository's sources. `update` refreshes sources the kit can
  verify it owns and reapplies the project's selection.
- Copilot commands are now explicitly invoked skills in the project's
  `.github/skills/` directory.

## 0.0.42

- On macOS, `init` and `update` accept the provenance added by the operating
  system to a new file. The CLI still verifies ACLs, flags and attributes
  present on the source file.

## 0.0.41

- The Portuguese, English, and Spanish READMEs use this version in the npmjs
  and GitHub Release examples.
- The publication verifier accepts the npm 12 metadata response and checks
  the tarball against the integrity approved by CI.
- The documentation introduces npmjs as the primary installation path and
  explains the GitHub options.

## 0.0.40

- Integration CI and publishing run from `main`.

## 0.0.39

- The installation wizard displays a markable list of agents. Use `agents
  --select` to edit the selection in an interactive terminal.
- The quick start shows how to simulate the installation, select a client and
  make the first query on new or existing projects.
- `next --intent run` indicates reference files to choose the team command. The
  inventory recognizes more design forms and guides preparation by Compose
  without executing application commands.
- `init --local` ignores untraceable files in `.pbai4devs` with a rule in the
  hub itself. Updates and synchronizations keep the choice.
- CI checks Git file and index preservation across languages, documentation
  projects, empty directories, and monorepos.
- Cancelling the wizard preserves files and returns exit code 130. The menu
  remains visible when standard error is redirected.
- Installation rejects a file in the destination path and detects a directory
  replaced by another process after the operation was planned.
- Diagnostics accept verified build-directory exceptions and still report
  private files that might become visible to Git.

## 0.0.38

- On macOS, the preview reports metadata blockers before applying an install,
  update, or sync.

## 0.0.37

- Generates native ZCode subagents with explicit tools by function and preserves
  project profiles when they take the same path.
- Distinguish Copilot's project and personal resources, adjust your ignore
  model, and delete agent folders from the application detection.
- Centralizes the orientation to migrate from Gemini CLI and corrects the
  examples of generated folders. Preserves the entries that Antigravity
  continues to use.

## 0.0.36

- Withdraw Gemini CLI of selection and resource generation. In the update,
  removes provenly managed references and preserves project files themselves.
  Antigravity continues to use `GEMINI.md`.
- Ask which customers will use the kit and save the choice per project. Without
  explicit selection or save, prepare the shared structure. `agents add` e
  `agents remove` adjust the existing selection.
- Displays a feature matrix and brings together licenses and credits in the
  plugins tab. OpenSpec and dotcontext MCP are optional integrations.
- Organize installation, synchronization and CLI in modules with specific
  responsibilities. It preserves the entry points and the format of the local
  state.
- Rinse the delivery, validation, synchronization and tools skills. Commands and
  manuals concentrate procedures and decisions per case.
- Review first use documentation and maintenance reference to connect
  installation, configuration, validation and update.

## 0.0.35

- The first use identifies whether the team wants to set up agents, plan,
  execute or document an existing system.
- `document` Gathers local evidence and generates a Markdown or JSON draft.
- The documentation flow per module links sources, tests and gaps to the
  documents that the project already maintains.

## 0.0.34

- Guide the verification at the installation terminal until the next stage of
  the project.
- Indicates a read-only plan when synchronization needs revision.
- Offers `next --integrations` before and after installation to locate where to
  consult BMad, OpenSpec, GitHub Spec Kit, TLC and Dotcontext.
- Explains in GitHub and npm when using the kit and when taking advantage of
  references from another method, with examples for new and existing projects.

## 0.0.33

- Migra ancient references of Claude whose origin and content are proven.
- Removes retired adapters from the default selection and clears your generated
  notes. Antigravity uses `.agents` and Kimi uses `.kimi-code`.
- Migrate the known AgentDevKit block 0.0.21 ed `.git/info/exclude` when there
  is a single worktree. Preserves the order of the active rules and records a
  local copy of the original file.
- Preserve local launchers and reuse those that already correspond to the
  generator.

## 0.0.32

- Connects planning, implementation, validation and revision by acceptance
  criteria, with shorter instructions and entry points per intention.
- Reuse approved plans, respect the stack of the existing project and inform how
  to prepare the local destination of the proofs of the review.
- Allows you to check the kit installed via npm without relying on a global
  executable and requires native tests of the syncer on Linux.
- Repeat once the file protection check on Windows when it exceeds the time
  limit. Explicit refusals continue to interrupt the operation.
- Validate installation and update with the local candidate package and audit
  the recovery receipts and provenance of the project matrix.

## 0.0.31

- In Windows, select a version of Node with Unicode path removal correction.
  Minimum in the series LTS 24 é 24.13.1.
- Registers installation and sync operations in a local journal. After a
  failure, preserves the partial state, indicates the previous copy and requires
  revision to resume the changes.
- Prepares substitutions in the private stage of the operation and verifies
  whether the volume allows publishing the files. Metadata checks include
  extended attributes on Linux and file permissions on Windows.
- The safety review prioritizes corrections by exposure and impact, cites the
  evidence of each finding and records pending checks.
- Checks the stable blobs of Git file and attributes before accepting a managed
  reference that differs only by CRLF; does not perform local filters.
- Corrects project identification without Git when Git local messages are
  translated; errors and interruptions keep blocking the operation.
- Preserves existing Gemini commands with unproven block and allows you to
  install the other features without adopting this file.
- Avoids repeating the reference when an existing Gemini prompt fully
  corresponds to the generated, preserving the file without claiming property.
- Keep `{{args}}` Consistent between CLI and the direct sync in shared Gemini
  commands, without doubling the marker present in the human text.

## 0.0.30 — 2026-11-14

- Improves detection of Node and npm with preloads that write on output without
  changing `NODE_OPTIONS`; ambiguous responses block download.
- Adds a reproducible matrix of new and existing projects, with snapshots per
  step and results kept in temporary directories.

## 0.0.29 — 2026-11-14

- Offers `--raw` to separate the output of the script from the metadata of the
  kit, with the instrumentation limits of the environment documented.
- Enlighten the preservation of the index in unwritten consultations of
  `git-commit`.

## 0.0.28 — 2026-11-14

- Chains runtime preparation, diagnosis and execution by `--executar`, with
  read-only plan and option not to install runtime.
- Reject invalid targets before preparing the environment and recognize the
  first compatible Node in PATH; documents the exit and isolation limits.

## 0.0.27 — 2026-11-14

- Enlighten that deactivating optional locks does not guarantee preservation of
  the bytes of the Git index and advises to interrupt queries without proven
  safe method.
- Dispose of the assurance of the test of consultations to the really exercised
  fixture.

## 0.0.26 — 2026-11-14

- Preserves the bytes of the index in the gate queries for supported cases and
  refuses settings that you cannot safely check.
- Requires coverage and comparison of files prepared in `check-commit`; blocks
  unproven flags, names, modes and transformations.
- It awaits the decision before editing documents with unresolved
  contradictions.

## 0.0.25 — 2026-11-14

- Checks the coverage and revised content before a fast-forward merge; blocks
  situations that the gate cannot prove.
- Enlighten the origin validation and merge interruption when the gate fails.
- Expands preservation tests in existing projects and explains the boundaries of
  the field `preserved`. The generated example projects remain local.

## 0.0.24 — 2026-11-14

- Preserve catalogs, configuration and existing blocks without proof of
  ownership, including when using `--force` or direct synchronization.
- Keeps the state consistent when synchronization updates managed outputs.
- Add collision tests, identical files, and preserve the Git index.

## 0.0.23 — 2026-11-13

- Correct the resolution of non-existent destinations directly under the root.
- It accepts reliable temporary aliases of macOS and refuses destinations that
  cross human links, including those indicated by environment variables.
- Orient roadmap and spec before technical configuration and add a state check
  before implementation.
- It also applies the verification to experts and guides Git queries that
  preserve the bytes of the index.

## 0.0.22 — 2026-11-13

- Codex Skills Discovery without duplication, with safe alternative when the
  main route is blocked.
- Synchronization and update reconcile the state without replacing human
  resources or metadata.
- Scripts recognize alias paths and mature examples use isolated outputs.
- Extended tests for combinations of customers, existing projects and Git
  preservation.

## 0.0.21 — 2026-11-13

- Automatic version tag creation after IC matrix approval.
- Publication triggered by automation with protection against tag collisions.

## 0.0.20 — 2026-11-13

- Agent-browser tool update compatible with its current distribution.
- Guidelines to consult and retrieve versions by posted tags.

## 0.0.19 — 2026-11-13

- Client folders are locally ignored by default, with project exceptions.
- The Git index and the files already tracked remain intact.

## 0.0.18 — 2026-11-13

- Synchronization preserves own resources, collisions and human changes.
- Cleaning obsolete resources requires proof of ownership.
- Commands and effects on documented files, index and backups.

## 0.0.17 — 2026-11-13

- The shared status folder is now called `.pbai4devs/state`.
- Existing installations migrate the data without changing the index or ignoring
  it.

## 0.0.16 — 2026-11-13

- Portable tests distributed between jobs for Windows and macOS.
- Subprocess diagnostics and improved IC waiting for releases.
- Instructions to recover the artifact from the correct IC attempt.

## 0.0.15 — 2026-11-13

- Experts and skills for architecture, backend, frontend, QA and performance.
- Code review and evidence-oriented adverse validation.
- Delegation of independent tasks with clear responsibilities and limits.
- Preserving existing files and settings covered by integration.
- Viewer read-only permissions compatible with OpenCode V2.
- Portable tests with limited competition and CLI fault diagnosis.

## 0.0.14 — 2026-11-12

- O `.gitignore` the root belongs to the project and is not changed by the kit.
- Local exclusions stay in Git and conflicts are informed before installation.
- Projects without Git receive guidance to activate protection after `git init`.
- Misambiguous denial, old blocks and traceable artifacts are diagnosed.

## 0.0.13 — 2026-11-12

- Agent cache protection even with generic denials in `.gitignore`.
- Extended compatibility matrix for the seven public projects requested.
- Two reproducible examples with product, design and three specs tested.

## 0.0.12 — 2026-11-12

- Existing inputs and resources receive references in the kit's own blocks.
- Human text, metadata and changes are preserved in updates.
- Gemini commands receive add-ons within the TOML prompt.
- Mixed files are not unindexed or ignored as if they were from the kit.
- Main title of README: Pathbit AI - AgentDevKit.

## 0.0.11 — 2026-11-12

- Safety Skills included in the facility, with guided review and correction.
- Agents, commands and rules connected in delivery and audit flows.
- Gitleaks, OSV-Scanner and Opengrep local, with revised versions and hashes.
- Offline audit and explicit preparation of bases, without account of external
  analysis.
- Written reports, actual scanner testing and preservation of own resources.
- Curated tools and skills with documented licenses, sources and limits.

## 0.0.10 — 2026-11-12

- Same package published in the npm and GitHub Packages, with the same version
  and bytes.
- Installation via npx in both registers, with credentials isolated by
  destination.
- Prerequisite Guides for Windows, macOS and Linux including Node/npm.
- README, wiki and release notes with both installation paths.
- Diagnosis of old registry mappings without deleting settings.

## 0.0.9 — 2026-11-12

- Human links and configurations preserved in the installation of agents.
- Collisions with own native resources are not overwritten by the kit.
- Synchronization maintains human resources, including `--force`.
- Preserved paths are informed without registering undue property.
- Matrix OSS check preexisting agents and independent synchronization.
- Inventory and document flow require reading and complements without
  replacement.
- Documentary exercises cover real projects and an empty project.

## 0.0.8 — 2026-11-11

- Preserving human files that look like generated notes.
- Ignore conflicts denied before recordings and revised rollback.
- Permissions kept in update, backup and restore files.
- Symbolic paths of blocked tools before external writing.
- Tool arguments preserved after `--`; help without valid project.
- Checking artifacts with their own names, files and nested rules.

## 0.0.7 — 2026-11-11

- Test artifacts and temporary folders protected in existing projects.
- Local rules respect the scope of the project and the exceptions of the user.
- Opt-in test on real clones, with fixed commits and file comparison.
- Explicit report of blockages by preexisting symbolic links.

## 0.0.6 — 2026-11-11

- Metadata npm with PathBit author, keywords and MIT license.
- README public without frontmatter, with absolute links to GitHub.
- Canon license installed in the hub, preserving the consumer's license.
- Stable version check, anonymous consumption and router update.

## 0.0.5 — 2026-11-11

- Documentation organized in guides, product and maintenance, with own indexes.
- Installation and next steps use the package named in public npm, without
  login.
- Notes and guides point to the registration and its version page.
- Publication checks installation, diagnosis and synchronization without
  authentication.
- Publication prioritizes secret `NPMJS_TOKEN`; without token, uses OIDC.

## 0.0.4 — 2026-11-11

- Code on `src/`, tests in `tests/` and publication in `scripts/release/`.
- Complete examples in `examples/generated/`, with versioned guide and commands.
- Preparing examples without relying on folders generated at the root.
- Updated example reports without reusing old results.
- Quick development guide and npm automations to check and pack.
- Compatibility of installation, update and publication maintained.

## GitHub Packages Distribution

- Single package `@pathbit/agentdevkit` installable by registration with npx.
- Publication of the artifact verified and resumed for existing tags.
- Authentication documentation and access to packages.

## 0.0.3 — 2026-11-11

- Sources of product, tests and automations concentrated in `.pbai4devs`.
- Agent outputs and local preferences outside the versioning.
- Declarative customer layouts and inputs generated with human preservation.
- Bootstrap JavaScript and use of npx maintained without own shell scripts.
- IC divided by responsibility and release reusing approved article.

## 0.0.2 — 2026-11-11

- Persistent selection of agents in installation and command `agents`.
- Installation and synchronization limited to chosen customers and dependencies.
- Removal of unmarked notes with preservation of own files.
- Packages checked as IC artifacts and manual generation by Actions.
- Releases reuse the tested package with checksum check.
- Bug forms and improvements and pull request template.
- Wiki organized by task: installation, CLI, flow, resources and recovery.
- Tool guides, tests, architecture, contributions and releases.

## 0.0.1 — 2026-11-11

- Extract from shared sources to the AgentDevKit repository.
- Origin `.pbai4devs` with skills, rules, commands, models and tests.
- Initial documentation in Portuguese, with entries in English and Spanish.
- CLI to install, update, diagnose and indicate next steps.
- Distribution tests to preserve projects and exclude local artifacts.

Validation results are in ignored reports and in the IC, separated from this
record of the delivered features.

[reading-pt]: ../../CHANGELOG.md
[reading-en]: CHANGELOG.md
[reading-es]: ../es/CHANGELOG.md
