---
description: Task group for the evolution and delivery of AgentDevKit.
status: in progress
---

# Platform evolution

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

This group gathers the evolution requests; see the [grouped list](GROUPS.md) for
priorities and follow-up. Mark each item done only after implementation and
validation; preserve existing files and configurations.

## Current validation

- The first group of the full pipeline on macOS passed: 37 tests.
- The next group found strict failures already pending in recovery, backup, and
  metadata. The run was interrupted after identifying them; the canceled tests
  are not product failure results.
- The full profile was reordered to run strict recovery first, keeping the other
  required suites after it. The current strict suite on macOS ended with 21
  passed, 17 failures, and three skipped; the following groups were not run. The
  32 tests of the pipeline logic passed on macOS and Linux. The removal failure
  suite passed with 31 tests on macOS and Linux after restore stopped deleting
  the file before preparing the previous backup. The change reduces a loss on a
  recreation failure, but does not solve the replacement races or the rest of the
  gate.
- Sync checks the backup content again after adjusting timestamps and stops the
  operation if it detects a change in the content or access time. The scenario of
  editing at that step passed on macOS and Linux, as did a test that simulates a
  time change. Linux uses reading without access update; the check may refuse
  files or systems that do not allow it. The check is not atomic and does not
  solve ancestor swaps or later edits; Windows and other filesystems remain
  unchecked. A test confirmed that the refusal of reading without access update
  stops sync and preserves the backup under review on Linux.
- An independent review pointed out possible legitimate refusals on volumes that
  update the access time or deny `O_NOATIME`. The Linux reread now opens the
  descriptor before applying restrictive permissions to the copy: in a fixture
  with distinct users, the backup of a file readable only by the group was
  produced with the original mode before the later protection. The full sync of
  this scenario is not supported yet: it is now refused before writing to avoid
  replacing a file with another owner or without owner read access. Another test
  revealed that planning may change an old access time before the backup; this
  preservation also remains pending. There is no Windows proof.
- The CLI and direct sync check the POSIX owner during planning and before
  applying. In a Linux fixture with distinct users, both refused the operation
  and preserved the content and the index; a simulated test also covered a change
  after planning on macOS and Linux. This does not prove preservation of groups,
  ACLs, simultaneous changes, or Windows support.
- An independent review pointed out that sync rollback removes a file before
  recreating it. A synthetic test confirmed, on macOS and Linux, that a
  recreation failure may leave the path missing. The regression is in the strict
  group; fixing the recovery without overwriting other content is still missing.
  An attempt to prepare the copy and rename it was discarded: tests showed a
  regression in the preservation of files created during restore.
- The normal path of `sync --force` now has an active test: the previous backup
  of the catalog was checked on macOS and Linux, with index, Git rules, and
  staged and unstaged human file preserved. It does not cover failure or
  concurrency.
- In installation and sync, a swap of the temporary name detected before cleanup
  now stops the operation and preserves the substitute. The test passes on macOS
  and Linux. Another strict test reproduced the loss when the swap happens
  between the check and the removal: the protection is still partial and not
  atomic.
- On macOS, 25 protection tests confirmed the covered cases of refusal when there
  is an ACL or extended attributes. An isolated experiment with `cp -p`
  preserved a synthetic ACL and attribute, both through the nominal source and
  through an inherited descriptor; rewriting the first copy kept the metadata.
  The experiment did not run the kit or prove safety against concurrency,
  arbitrary metadata, recovery, or portability.
- A proof of a directory reference after renaming worked on the tested Linux and
  returned `ENOENT` on the tested macOS. It was not integrated into the product;
  it does not prove ancestor protection or compatibility with other
  environments.
- On the router, index, `.gitignore`, configuration, and Git exclusions kept the
  previous hashes; the candidate installation still shows conflicts and is not
  ready to be published as a fix for these cases.
- The candidate now treats a structural barrier in Claude rules as a conflict on
  updates, preserving the reason for the path. Tests exercise `doctor`, `update`,
  and `--force` with an unmanaged link and staged Git. The initial installation
  keeps the additive behavior; this does not solve the migration of the other
  conflicts or prove safety against concurrency. The Claude suite passed on macOS
  (37 tests) and on Linux (36, one skipped). The candidate's diagnosis on the
  router still returns pending items.
- A human directory with the name of a Claude rule used to cause a generic error
  during planning. The candidate now records the preserved directory and blocks
  the update; `init` still adds the kit without removing its content. A fixture
  also checked the case of a human file in place of the ancestor. The Claude and
  coexistence suites passed on macOS (52 tests); on Linux, the Claude suite
  passed with 39 tests and one skipped. An earlier run was discarded because it
  coincided with code editing during the test.

## Request map

The messages were consolidated by subject, including decisions that replaced
earlier requests. The [roadmap](../../product/roadmap.md) keeps the delivery
history; the numbered items below record the progress of this revision.
A documented or published feature still needs the indicated proofs.
The [inventory per resource](RESOURCE-VALIDATION.md) shows the individual proofs
recorded and the ones still missing for version `0.0.21`.

- **Project safety:** additive integration, collisions, migration, recovery, and
  concurrency; preserve files, index, and Git configuration. The root
  `.gitignore` belongs to the project. See items 1, 9, and 10.
- **Structure and clients:** keep `.pbai4devs` as the source; select clients and
  generate their pointers, without replicating tools, scripts, or templates.
  Validate clients and native resources, including Copilot and Antigravity. Items
  9 and 10.
- **Workflow:** guide configuration, product, UX/design, architecture, roadmap,
  specs, and implementation in that order; gather questions before the plan and
  check acceptance criteria. Do not invent product content. See continuous
  evolution in the roadmap.
- **Specialists and quality:** evolve architecture, backend, frontend, QA,
  security, review, and performance; use subagents when available and
  proportional adversarial proofs. See items 2, 6, and 9.
- **Tools and tests:** check automatic installation of a missing Node and
  installation, update, and validation of the tools in one command per system;
  standardize browser or desktop proofs when appropriate. Version tests and
  recipes; ignore results, case variations of `.playwright*`, and temporary
  clones or projects. See continuous evolution in the roadmap.
- **Distribution and CI:** validate package and metadata, public npm and GitHub
  Packages, useful installers, releases and tags of the same version; test CI on
  Linux, macOS, and Windows. Publish to both registries after the gates and
  validate the installations. See items 4 and 8.
- **Documentation and community:** keep README, wiki, guides, examples, issues,
  and links clear and current; document the commands and preserve the human
  authorship of commits. Validate Markdown with frontmatter suited to the type,
  and lint. See items 3, 5, 7, and 8.
- **Application to the router:** validate the installed version and the commands
  without changing human files, index, or `.gitignore`; apply new versions only
  after proving preservation. See items 1 and 9.
- **Local operation:** investigate unwanted OpenCode sessions or loops and
  document the manual removal when identified; do not create schedules without a
  request. Check pending.

## Progress

The narrative record of evidence for each item left this file; see
`git log -p -- docs/tasks/platform-evolution/TASKS.md`.

1. [-] **Preservation and migration:** finish the tests and fix directory
   migration and error diagnostics, without deleting data or changing the index.
2. [-] **External practices:** compare [ECC](https://github.com/affaan-m/ECC) and
   [Superpowers](https://github.com/obra/superpowers) with the kit. Prioritize
   evidence-based assessments, diagnosis, and review; respect licenses and avoid
   copying unnecessary content or enabling automations without a request.
3. [ ] **Authorship:** check code, documentation, metadata, and history to be
   published; remove references to the agents used in development without
   removing compatibility instructions. Reinforce in the Git skills that agent
   authorship, committer, and co-authorship must not appear in commits.
4. [-] **Installation:** check publishing on npm and test useful ways to run with
   npm, Yarn, pnpm, and Bun, documenting versions, prerequisites, and observed
   limitations; do not claim compatibility without proof.
5. [-] **External links:** inventory and test the versioned links, check
   relevance, and fix destinations; distinguish a proven failure from blocking,
   authentication, access limit, or temporary unavailability.
6. [-] **Performance:** add to the flow the prior definition of load, metric,
   limits, and comparable proof, according to the article provided; avoid
   assuming a universal percentile or number of repetitions.
7. [-] **Examples:** create useful synthetic examples for new and existing
   projects, preserving human data and without private content.
8. [ ] **Delivery:** review files and index, sensitive data, tests,
   documentation, and published package. Then create a commit with the user's
   identity and push the authorized changes; check the remote result.
9. [-] **Compatibility and execution:** validate published versions in existing
   projects and run each skill and agent individually.
10. [-] **Sync:** recognize strict legacy references without assuming ownership
    or overwriting them, keeping the unchecked scope alert.

Results, captures, and temporary projects stay out of Git. Record here or in the
roadmap the evidence, pending items, and real limits of each stage.

[reading-en]: TASKS.md
[reading-pt]: ../../pt-BR/tasks/platform-evolution/TASKS.md
[reading-es]: ../../es/tasks/platform-evolution/TASKS.md
