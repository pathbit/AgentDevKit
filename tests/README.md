---
description: Tests of the AgentDevKit package, installation, and distribution.
---

# Package tests

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Test code and fixtures are versioned and are not copied to the served projects.
Clones and results are kept in `tmp/`, `.agent-tests/`, or a temporary
directory, outside Git; an explicit local output requires a proven ignore.
For a single file, use `node --test tests/<file>.test.mjs`.

## Commands by goal

| Goal | Command | Prerequisite and output |
| --- | --- | --- |
| Test the product | `npm test` | Node 24+, npm, and Git. |
| Check resources, links, and documentation | `npm run check` | — |
| Check everything and the real package | `npm run verify` | Builds the tarball and passes it to the distribution test. |
| Install, update, and preserve files with the real package | `npm run test:distribution` | Without `AGENTDEVKIT_TARBALL`, generates a temporary package. |
| Update from the published version to the candidate | `npm run test:upgrade -- --from-version <version> --to-tarball <tgz>` | Network, with `--from-version`. Result in `tmp/upgrade-packages/`, with source and hashes of both packages. |
| Install and update in the real projects of the [matrix](fixtures/oss-projects.json) | `npm run test:oss -- --tarball <tgz>` | Network; outside `npm test`. Clones and evidence in `tmp/oss-compatibility/`. |
| Inventory and documentation maintenance in the same projects | `npm run test:docs -- --tarball <tgz>` | Network. |
| Checkout package on an isolated Linux, without network | `node tests/compose-package-smoke.mjs` | Node 24+, npm, Git, Docker Compose, and the local `node:24-bookworm` image. |
| Real `.dockerignore` filter | `node tests/dockerignore-context.mjs` | Docker Buildx; depends on the local builder. |
| Installation without application dependencies (empty folder, documentation, seven languages, and monorepo) | `node --test tests/project-portability.mjs` | Node 24+ and Git. |
| 40 synthetic projects per round with an extracted package | `node tests/project-matrix.mjs --package <folder>/package --version <version>` | Node 24+. `RESULT.json`, snapshots, and logs in an exclusive folder. |
| Consistency of a preserved matrix output | `node tests/matrix-audit.mjs <output> <source> --package <folder>/package --runner-root "$PWD"` | `<output>` contains `RESULT.json`; `<source>` is the parent directory of the file in the `report` field before moving the output. |
| Discovery of skills and profiles in native clients | `node tests/native-client-matrix.mjs --package <folder>/package --version <version>` | Node 24+, a trusted package, and the OpenCode and Copilot CLIs. |
| Update of projects with the Gemini CLI selection | `node --test tests/retired-client-migration.test.mjs` | — |
| Claude rule scope | `node --test tests/claude-rule-scope.test.mjs tests/claude-rule-scope-integration.test.mjs` | — |
| Concurrent recovery with mandatory prerequisites | `ADK_STRICT_RECOVERY_TEST=1 node --test tests/concurrent-recovery.test.mjs` | See "Prerequisites per platform". |
| Windows CI profile | `node scripts/release/pipeline.mjs native-windows` | Windows, NTFS, Node 24, npm and Git. |
| macOS CI profile | `node scripts/release/pipeline.mjs native-macos` | macOS, Node 24, npm and Git. |
| All optional portability groups | `npm run ci:portable` | Local run on the current OS. |
| Native metadata gate, same as CI | `node scripts/release/pipeline.mjs native-macos-metadata` | macOS. |
| Mode of sync temporary files | `node --test tests/sync-temporary-privacy.test.mjs` | macOS or Linux. |
| Managed block in 40 TOML examples | `node tests/toml-preservation-proof.mjs` | Outside the default suite. [Draft spec](../docs/specs/toml-preservation/SPEC.md). |
| Audit a proof with a model that was already run | `node tests/<auditor>.mjs <proof> <original fixture> <local package>` | See "Evidence auditors". |

Runners and auditors return `1` on failure, block, difference, or incomplete
matrix.

## Test a local tarball

When validating a delivery, generate the checkout tarball once and reuse it.
`AGENTDEVKIT_TARBALL` requires an absolute path.

```console
npm run build
version=$(node -p 'require("./package.json").version')
archive=".agent-tests/release/$version/agentdevkit-$version.tgz"
published=$(npm view @pathbit/agentdevkit@latest version --registry=https://registry.npmjs.org)
AGENTDEVKIT_TARBALL="$PWD/$archive" npm run test:distribution
npm run test:upgrade -- --from-version "$published" --to-tarball "$archive"
work=$(mktemp -d)
tar -xzf "$archive" -C "$work"
node tests/project-matrix.mjs --package "$work/package" --version "$version"
```

## Options and variables

| Where | Option or variable | Effect |
| --- | --- | --- |
| `test:distribution` | `AGENTDEVKIT_TARBALL=<tgz>` | Tests the given tarball and records the before and after hashes in `.agent-tests/release-artifact-verification.json`. `npm run verify` passes the tarball it has just built. |
| `test:upgrade` | `--from-version <version>`, `--from-tarball <tgz>`, `--to-tarball <tgz>` | Published source or local file; without `--to-tarball`, packs the checkout. |
| `test:oss`, `test:docs` | `--tarball <tgz>`, `--version <version>`, `--project express`, `--help` | Without package arguments, `test:oss` packs the checkout and `test:docs` reuses that tarball. `--tarball` expects the checkout version; add `--version` if it is another. `--version` alone checks public npm. `--project` runs one case. |
| `project-matrix.mjs` | `--rounds <n>`, `--start-round <n>`, `--jobs 1..4`, `--output <dir>` | 40 cases per round, up to 100 rounds (`--rounds 25` plans 1,000 projects). `--start-round 11 --rounds 5` runs rounds 11 to 15 with the numbering of the full matrix. No global time or disk limit. |
| `compose-package-smoke.mjs`, `native-client-matrix.mjs` | `--output <dir>` | As in the matrix: existing temporary directory, outside Git repositories; the runner creates a new subfolder. On macOS, `/tmp` is accepted; links are refused. |
| `claude-agent-evidence.mjs` | `--recorded-project <original path>` | Compares the paths recorded in the events of a moved proof. |
| `copilot-fleet-evidence.mjs` | fourth argument `original` or `path` | `original` for package pointers; `path` for the experiment that makes the path visible in the link. |
| Recovery and special bits | `ADK_STRICT_RECOVERY_TEST=1` | A missing prerequisite fails the test instead of skipping it. The pipeline `full` profile sets the variable. |
| Local launcher test with Node 18 (`runtime-minimum.test.mjs`) | `ADK_TEST_NODE24=<absolute path>` | Node 24 with npm: the test prepares an isolated cache and confirms that the bootstrap selects it. It does not test the runtime download. |

## Prerequisites per platform

- **macOS:** the native cases of the `mac-*` tests, those of
  `state-directory-xattr`, and the twelve of `concurrent-recovery` only run on
  it. The `native-macos-metadata` profile requires all twelve, with no skips or
  TODOs.
- **Linux:** the three extended attribute cases of `concurrent-recovery` require
  Perl with `syscall.ph` and a compatible volume.
- **Windows:** the POSIX recovery and backup capture tests, the special bit ones,
  `makefile-guards`, and `xattr-stage-diagnostics` are skipped.
- `makefile-guards` requires GNU Make and a POSIX shell;
  `xattr-stage-diagnostics`, npm and `tar`.

## Read the results

- **Project matrix.** `coverageAssessment` summarizes the five operations and
  `coverage` keeps only the last one: judge the case by the aggregated status and
  by the assessment. A stage without valid coverage, a timeout, or excess output
  leaves the case unchecked. `ruleScopes` records the scope proofs; human sources
  and ambiguous scopes stay `not-verified`. Compare batches only with the same
  package and the same runner revision: the report does not reconcile gaps or
  overlaps.
- **Matrix audit.** `audit: consistent` indicates consistency even when
  `matrixStatus` is `failed` or `not-verified`; check both.
- **Real projects.** A block due to preexisting configuration shows up as a
  failure, with the files preserved. In Zod, the `CLAUDE.md`, `README.md`, and
  `.codex/skills` links are preserved. EF6 may block the installation when an
  existing `.gitignore` exception exposes test caches.
- **Native clients.** Structural reference, discovery, and execution are recorded
  separately for each skill and profile. The runner does not use a model: every
  execution stays `not-run`.

## Evidence auditors

They check the events of a proof already done, without calling the model again.
The original proof may consume service credits. The evidence stays outside Git
and is not sanitized: input events may contain sensitive data.

| Auditor | Checks |
| --- | --- |
| `copilot-evidence.mjs` | Discovery, invocation, reading, markers, and protected files of a skill in Copilot; rejects unexpected tools. |
| `claude-evidence.mjs` | Invocation, loaded pointer, source reading, markers, and protected files in Claude Code. `unavailable` includes a missing, duplicated, or out-of-order result. |
| `claude-agent-evidence.mjs` | Delegation to [Claude Code](https://code.claude.com/docs/en/sub-agents) profiles. `passed` covers selection, reading, response, event order, and preservation; `swarmPassed` also requires observed parallelism; `childPromptTextObserved` says whether the child's prompt appeared. |
| `copilot-fleet-evidence.mjs` | Delegation and reading by each subagent in Copilot; refuses the proof if a read outside the fixture has no explicit denial. |

## What the tests do not prove

- **Real use.** The proofs are structural: files, Git index, hashes, and
  discovery. They do not run skills, agents, clients, or the cloned
  applications, and do not prove the activation of a rule in the client or the
  quality of a text written by a model.
- **Concurrency.** The checks are not atomic: they do not detect a change
  reverted within the same process or a swap between the check and the write. Do
  not change the folder of a run in use.
- **Metadata.** ACLs, hidden attributes, directories, and other file systems are
  only covered where there is a fixture. On Windows, only the write bit reported
  by Node is compared. Refs and Git metadata outside the paths listed in the
  fixtures do not go into the snapshots.
- **Authenticity.** No runner or auditor authenticates the package, the run, or
  the reviewer. Auditors compare paths as text and do not detect an internal link
  that points outside.
- **Isolation.** `--package` runs the given code with the user's permissions: use
  only a trusted package and binaries, or an external sandbox. Isolated HOME,
  XDG, and global Git do not block the network or the file system, and real
  credentials and configurations are not tested. On Windows, a timeout ends only
  the child process.
- **Other versions.** The matrix uses only the CLI of the tested package: update
  from another version is done with `test:upgrade`. Collision of custom catalogs
  is not tested.
- **Known pending items.** Concurrent replacement of the temporary file after a
  successful link and the complete rollback have no proof yet. The TOML proof
  does not replace an independent parser or real clients. The Compose smoke test
  does not cover agent flows, concurrent recovery, Windows, or the published
  package; the `.dockerignore` one does not cover bind mounts.

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
