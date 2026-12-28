---
description: Conservative recovery after a failed installation or sync.
status: draft
---

# Conservative recovery after failure

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Eliminate the loss reproduced during the rollback of the installer and the
synchronizer, preserve paths that people may have modified, and offer
information for manual recovery. This proposed guarantee covers recovery after
failure; it does not eliminate the concurrent editing window during normal
application. The implementation is being checked and acceptance is still pending.

## Functional requirements

- After a failure in a mutating operation, automatic recovery does not remove,
  rename, restore, write, or change the mode of public paths that may have been
  created, replaced, or removed, including state, migration, directories, and
  uncertain results. The project may stay partial.
- Before the first mutation of public paths, prepare a recoverable backup and a
  manifest of all affected preexisting items, including removable ones and
  state; record planned actions, absences, and available modes. A failure in
  preparation prevents the public mutation. Preserve backups and hierarchy on
  failure.
- Record the start before the mutation and completion only after all stages. A
  pending item, invalid record, or unknown result blocks mutating `init`,
  `update`, `lang`, `agents` change, and `sync`, including the direct
  synchronizer. Queries and safe diagnosis stay accessible with a partial or
  invalid state. If a reliable plan cannot be simulated, report the limitation
  without inventing a result. Resolution requires review and explicit action by
  the operator, without automatic replacement of the current content.
- Human, JSON, and direct sync errors report the original failure, partiality,
  affected or uncertain paths, backup, and next steps, with an indication of
  truncation and a failure exit, without printing file content or secrets.
- Guide the operator to stop writers, create a backup or checkpoint, compare the
  backup and the current content, review creations, removals, state, and
  migration, and run diagnosis and a new plan. Do not recommend a blind copy of
  the backup or a reset of the Git index.

## Non-functional requirements

- Preserve bytes and record available modes in the backup, without changing
  index, Git configuration, or existing ignores. Backups and manifests may
  contain sensitive data; document location, visibility, and life cycle.
- On POSIX, create private directories with `0700` and private files with `0600`;
  keep original modes as metadata. On each platform, check effective ACLs or
  declare the limitation: POSIX bits do not prove secrecy.
- Protect stage and temporary files, handle cleanup failures and leftovers
  without blind deletion of public paths. The private stage used in planning must
  not create a pending item confused with that of the consumer project.
- Updating an existing file must preserve metadata and respect its protections,
  including an ACL that denies writing and an immutable flag when available.
  A benign ACL must remain supported and preserved; if the protected operation
  cannot be done safely, refuse before public mutations.
  The structured main cause of this refusal, including when wrapped, must
  identify the target in `path` and the protection through `EACCES`, `EPERM`,
  `E_PROTECTED_METADATA`, or `E_METADATA_UNSUPPORTED`. An error on another path,
  with only the destination of a rename, or occurring only in cleanup does not
  prove this refusal before the mutation.

## Scope and out of scope

Includes installer, direct synchronizer, backups, pending items, state migration,
diagnosis, and guided recovery. It does not guarantee preservation against
concurrent edits during normal application, atomicity across files, or automatic
recovery after interruption; it does not change the index or offer `undo`. A
backup captured during editing may not be coherent. Publishing, removal,
directory, alias, and link races during application require separate work. Old
versions of the kit may not respect new records or blocks and must not be
presented as protected by this change.
The public paths cover files, directories, and project state that people or other
tools may change. Private backups and records must have checked location and
ownership; their cleanup does not authorize deleting replaced paths or paths
whose identity is uncertain.

## Technical constraints and pending decisions

### Metadata per platform

The orchestration stays in Node. Before changing an existing file, the installer
and sync need a proven way to inspect and preserve its protections and the
relevant metadata, including in the backup. The check must distinguish proven
success, unavailable feature, and error; an unknown result does not authorize
claiming that there is no metadata. The same contract must cover removals and
state files. The strategy and distribution of any native component have not been
decided yet.

If a compiled component is needed, the distribution must keep working with a
single npm package runnable through `npx`, without a compiler or `postinstall`
in the consumer project. Direct sync must also be able to use it after
installation, outside the temporary `npx` cache. Validate source, integrity, OS,
architecture, and ability to run; absence or failure is not confirmation of
preservation. The choice between an executable and
[Node-API](https://nodejs.org/api/n-api.html), the supported targets, and the
assembly of the same artifact for both registries are still being evaluated. The
package accepts Node 18 for the bootstrap; the prepared CLI requires Node 24 or
later.

On macOS, [`fcopyfile`](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man3/copyfile.3.html)
offers options for ACLs and extended attributes; copying metadata does not prove
that changing the original is allowed. On Linux,
[`listxattr`](https://man7.org/linux/man-pages/man2/listxattr.2.html) and related
APIs need to be evaluated per filesystem and namespace; external utilities cannot
be presumed. On Windows, the evaluation must include
[security descriptors](https://learn.microsoft.com/en-us/windows/win32/fileio/file-security-and-access-rights)
and the other data supported by the filesystem. The documentation of
[`fs.copyFile`](https://nodejs.org/api/fs.html#fscopyfilesrc-dest-mode-callback)
does not establish the complete contract required here. None of these references
on its own proves authorization, full preservation, or safety against concurrent
changes.
According to the [GNU manual](https://www.gnu.org/software/coreutils/manual/coreutils.html),
`cp -a` and `--preserve=all` may not report a failure to preserve xattrs. A
success status from these commands does not prove the metadata was copied.

An isolated proof on macOS ARM64 copied metadata between two synthetic files
through descriptors: a benign ACL and an observed extended attribute matched,
with no change to the bytes. The helper was compiled only in the temporary folder
of the proof and is not part of the package. This result does not prove effective
permissions, all metadata, other filesystems, or platforms.
A second Node-API prototype was loaded by Node 24 and 26 on the same macOS and
copied the same types of benign metadata between synthetic files. It also stays
temporary and does not prove distribution, authorization, or safety under
concurrency.
In another trial on APFS, copying the benign ACL and the xattr preceded the
replacement of a synthetic file with new bytes; both remained in the observed
result. Mode, UID, and GID only matched in the fixture. This proof does not
establish authorization, durability, or preservation of all metadata.
On Linux ARM64, another Node-API prototype copied a synthetic `user` attribute on
tmpfs with Node 24. This trial does not cover ACLs, other namespaces,
filesystems, architectures, or integration.
On Linux ARM64 `overlayfs`, a proof copied a benign ACL and a synthetic xattr
between files, with independent comparison during the copy. On tmpfs, the ACL
returned `ENOTSUP`; on musl, the library or its symbols were unavailable. The
demonstration backup did not test restore and does not prove authorization or
secrecy.
In another isolated trial on ARM64 `overlayfs`, a temporary addon copied a benign
ACL and three synthetic attributes to a backup and to an updated file in glibc
and musl environments. An independent C reader checked the values and the ACL;
the addon itself checked the names. The fixture on tmpfs could not create the
ACL, so the fallback was not tested. The addon ignores other namespaces, and the
check to refuse them happened only in the trial; it is not integrated into the
kit. This does not prove authorization, real recovery, or full preservation.
A second version refused a synthetic list with an unsupported name before the
copy. The check of the values remained external and the destination was new;
other real namespaces and preexisting attributes on the destination were not
tested.
Another prototype queried only the size of the list of accessible attributes in
48 scenarios of an experimental package: 12 changes and 36 expected refusals.
The tests used ARM64 and x64, the latter under translation, on glibc and musl
images; they do not prove native x64, benign ACL support, hidden attributes, or
distribution.
In another isolated proof on macOS ARM64, `fcopyfile` with `COPYFILE_CHECK` and
metadata returned zero and changed the synthetic destination: it copied ACL or
xattr in the corresponding cases and modified the date in the simple case. The
`copyfile` variant by paths reported the metadata in these examples without the
same observed change. Do not use the descriptor variant as a read-only query
based on that flag; confirm behavior per system and filesystem before choosing an
API.

`stat`, hash, or identity followed by `rm` or `rename` are not atomic
conditional replacement or removal of a name; hardlinks and descriptors do not
close that window. The project must record start and completion receipt under
exclusive and distinct names, without overwriting or deleting by name after a
check, and treat ambiguous publication and incomplete receipts as pending.

Before implementation, review and decide the protocol for cooperative
coordination, detection and resolution of an abandoned lock, publication and
validation of records, and explicit resolution. The coordination does not block
editors. Define the private location, the behavior for a project root that does
not exist yet, and staging on the same file system, including `EXDEV` and Windows
limitations. Do not presume that checking and then removing a lock by name is
safe.

Classify all commands and direct entries by their effects, including `tools`,
which forwards arguments to another process. A pending item must prevent the
mutations covered by the protocol; safe queries need to work even with a partial
state. Define how to handle `dry-run` when a reliable plan cannot be built and how
to prevent a new command from ignoring the classification.
The isolated module `recovery-effects.mjs` classifies CLI options as query,
planning, mutation, opaque, or unsupported; `tools` is always opaque. It does not
consult the journal or block actions. Before integration, it remains to be
ensured that the classification matches the executed options, to cover direct
sync, and to define the handling of queries with partial state. A planning
classification does not prove the absence of effects on temporary files.
Test process interruption separately from power loss and do not attribute
durability to a platform just because `fsync` exists in Node.

Examine the mode at the moment temporary files are created: in the previous sync
implementation, writing happened before `chmod` and a permissive mask could
temporarily expose the content. Also review messages that propagate
`error.message` to prevent sensitive content from appearing in diagnostics.
Prove both with synthetic fixtures; static analysis alone does not prove exposure
on every machine.
A fixture with `umask 000` observed mode `666` in the previous implementation for
a `600` destination on macOS and Linux; there is no proof of access to real data.
The fix and the test in `tests/sync-temporary-privacy.test.mjs` handle this case
for existing files on POSIX; creation of new files, Windows, and ACLs require
their own analysis. This does not complete the broader requirement of AC-007.

Do not follow symbolic links out of the destination. Define how to represent
links, hardlinks, special types, and unsafe ancestors in the backup; refuse,
before the mutation and with a diagnosis, what cannot be handled safely. A
concurrent swap during capture remains outside the guarantee.

An investigation in `tests/recovery-plan-coverage.test.mjs` compared a capture
candidate with Node calls observed in init, migration, and obsolete removal
fixtures. `plan.changes` alone does not cover directories; the candidate is a
test approximation, not a production implementation. A missing root and the
complete plan before the writes of direct sync still require a solution.
The proofs cover only the success path, Claude and Codex clients, and
instrumented synchronous calls on macOS and Linux. They do not check actions and
types against each entry, internal system calls, or subprocesses. The calls that
create the root itself are identified but stay outside the candidate: its previous
state needs to be represented separately.
The installer derives the pruning candidate paths before application and uses
these chains in execution, checking each directory when it reaches it. This list
is conditional and does not capture the previous state, creations, migration,
temporary files, or other effects; it does not authorize removal or constitute a
backup.
It compares the candidates before the writes, before pruning, and before the
removed roots. These checks do not make the whole plan immutable or eliminate
changes between check and operation; a late failure still uses the existing
rollback. Normal plans use arrays; external plans accept arrays or Set for
removed roots. Other iterables are refused before the backup because they may not
allow repeated comparisons.
The sync shares an internal sequence of logical actions between the path check
and execution. Each write contains a lexical chain of candidate parents,
consulted again at the moment of creation; it does not capture state or identity
of the directories. Temporary files, backups, and rollback effects stay outside
this sequence, which is not a complete recovery plan.
An internal inspection in query mode presents this sequence without file content.
Fixtures with inert callbacks compared create, update, and remove actions with
observed calls; callbacks, subprocesses, temporary files, and failures stay
outside this coverage. The inspection includes paths and hashes of the observed
files or `null` for absences. These values serve diagnosis and may become
outdated; other types are flagged as unsupported. The inspection does not
authorize the operation or replace a backup.
The prototype `tests/fixtures/recovery-capture.mjs` captures the paths and their
ancestors in an existing real root, compares expected hashes, and refuses links,
shared hardlinks, and files changed during reading. The tests compare it with the
candidate for init, migration, removal, and the logical sync plan.
The installation capture proofs passed on macOS and in a Linux ARM64 container;
Windows has not been checked yet. It does not determine the complete effects,
does not capture ACLs or extended attributes, and does not make the query atomic;
it is not distributed or used by installation or sync.
In a swap of a directory for a link before opening, the fixture refused the
different identity before reading the bytes. Opening by path can still reach the
external destination. A swap before the `lstat` of the file may also allow an
external read before detection; the strict proof covers this gap. These results
do not authorize integrating the component.
A separate experimental inspection describes the missing root, the missing
components, and the identity of the existing ancestor, without creating
directories. Fixtures on macOS and Linux detected an observed concurrent
creation; the inspection does not reserve names, is not atomic, and is not yet
tied to the backup manifest.
Another isolated proof used `openat` by descriptor on macOS and Linux ARM64: it
refused static links and links at the final file and read the originally opened
directory after an ancestor swap. The proof does not demonstrate containment
after renames, metadata protection, distribution, or Windows compatibility; no
experimental binary is part of the package.

An isolated variant interrupts restore after publication and passed ten
preservation scenarios on macOS. The complete strict suite still had three
failures: two in temporary file cleanup and one fixture that required restore.
Without a journal, a second installation continued on top of the partial project.
With an experimental journal and a synthetic manifest, the second installation
was blocked, but direct sync still ran. The variant does not prepare a checked
backup, does not integrate both entries, and does not authorize a release.
A second isolated proof tied a real backup of 781 entries to the journal start
and checked the previous bytes of `AGENTS.md`; the next attempt was blocked.
Reserving after the old backup had created an extra backup in the blocked
attempt; by moving the reservation earlier, this did not happen in the fixture.
The test covers one init on macOS and does not prove the complete capture, safe
directories, sync, interruptions, or Windows. The variant stays out of the
product.
In the same fixture, two updates without actions initially produced new records;
an experimental selection left the generation intact and still refused an update
without actions when there was already a pending item. The selection does not
cover all possible effects and requires review before integration.

Specify the order and persistence of backup/manifest, start, mutations, and
receipt, using `fsync` when available and recording support and failures of files
and directories. Distinguish process interruption from power loss; do not promise
unproven durability. These details, as well as the form of resolution and the
reconciliation of the historical contract, still need to be defined and checked.

## Acceptance criteria

- **AC-001:** After a failure in create, update, or remove, including ambiguous
  publication, there is no automatic mutation of public paths in the installer or
  sync.
- **AC-002:** Human substitutes with equal or different bytes survive at the
  limits of the old recovery; bytes, mode, and identity are preserved when
  checkable, and affected or uncertain paths are reported.
- **AC-003:** Backup and manifest cover preexisting items, removable ones, state,
  modes, and absences before the first public mutation; a preparation failure
  prevents it.
- **AC-004:** After the recorded start, a failure, interruption, or invalid
  receipt leaves a detectable pending item and blocks mutations in both entries
  until explicit resolution; queries and diagnosis stay available.
- **AC-005:** Human, JSON, and direct sync outputs report cause, partiality,
  paths, backup, and recovery, without content or secrets, with truncation and a
  failure exit.
- **AC-006:** Recovery does not change partial state or migration, directories,
  index, and Git configuration, nor use partial state as proof of completion.
- **AC-007:** Backups and temporary files meet the checkable privacy of the
  platform; cleanup failures are reported without destroying public substitutes.
- **AC-008:** Documentation describes manual review, partial project, privacy,
  and real limits of concurrency and durability.
- **AC-009:** Relevant regressions and proofs on the supported platforms pass;
  historical tests are adapted without removing protection of human content.

## Check plan

The additional methods below are proposals to confirm before approval. Use
synthetic fixtures and versioned test code; keep logs without secrets in
`.agent-tests/conservative-recovery/<run>/`, without versioning them. Each
acceptance criterion requires a passing proof; all are pending.

- **AC-001 — pending:** Tests trace mutating calls after a failure in an update in
  the installer and in sync. On macOS and Linux, the sync case recorded removal,
  write, and mode change calls on the pointer; it fails with the current code.
  Expand to create, remove, and ambiguous publication in both entries; the
  tracing covers only instrumented APIs and does not prove the absence of other
  mutations. Proposed evidence: `operacoes.log`.
- **AC-002 — pending:** With Node 24+, run the command below. Six additional
  cases swap content after publication and before recovery, without depending on
  a removal, and check bytes, mode, and identity. Expand the proof to other types
  of change and failure points. Proposed evidence: `concorrencia.log`.

  ```sh
  ADK_STRICT_RECOVERY_TEST=1 node --test tests/concurrent-recovery.test.mjs
  ```

- **AC-003 — pending:** Proposed backup/manifest tests, with failures at each
  stage. Use fixtures with files, directories, state, absences, links, and
  special types; require a safe backup or refusal before a public write.
  Evidence: `backup.log`.
- **AC-004 — pending:** Proposed tests of an interrupted subprocess and two
  cooperative processes, using CLI and direct sync. Start, migration, partial or
  ambiguous receipt, and abandoned lock keep the block; query and explicit
  resolution work. Include commands forwarded to subprocesses and ensure that new
  commands do not escape the classification. Evidence: `pendencia.log`.
- **AC-005 — pending:** Proposed tests of the CLI in PT/EN/ES, human and
  `--json`, and direct sync. Check the original error and guidance, without
  synthetic bytes or secrets, and correct limits and codes. Evidence:
  `diagnostico.log`.
  A local increment reports known backup paths as uncertain and advises reviewing
  possibly incomplete copies. Fixtures exercise an immutable error, grouped
  cause, JSON output, and direct sync, including a failure in the private stage.
  This does not prove all languages, outputs, failures, or the general absence of
  sensitive content; the criterion remains pending.
- **AC-006 — pending:** Migration and failure tests with a Git repository and a
  staged index. Compare bytes, modes, directories, index, and configuration
  observed after the failure; no automatic restore. Evidence: `estado-git.log`.
- **AC-007 — pending:** Tests of mode, ACL, or declared limitation on each
  platform, with cleanup failures. Check permissions from creation, including with
  a permissive `umask`, reported leftovers, preserved data and substitutes, and
  recorded limits of ACL and durability. Evidence: `privacidade.log`.
- **AC-008 — pending:** Review of guides and PT/EN/ES messages against the
  executed scenarios. Manual recovery and the limits match the proven behavior.
  Evidence: `documentacao.log`.
- **AC-009 — pending:** Relevant tests, project suite, and CI on Linux, macOS,
  and Windows, with independent review. Regressions and platform cases pass,
  without hiding failures or eliminating human protection. Evidence:
  `regressoes.log`.

### Reproduction before integration

In the previous round, eleven strict portable tests failed: eight reproduce
creation and update substitutions in the installer and sync during rollback, two
test the cleanup of the temporary file after a successful publication, and one
traces installer calls after the failure. A later test also observed sync calls
after failure, on macOS and Linux. The losses were reproduced on these systems.
The strict proof also includes a creation outside the project through a
concurrent swap of an ancestor of the backup folder. It also fails on macOS and
Linux and requires treatment separate from recovery. In the isolated backup
helper, another fixture swapped the blobs directory for a link and observed
creation outside the root before the error. The helper assumes trusted and stable
ancestors and is not connected to the installer or sync; this assumption needs to
be handled at integration.
Four native metadata tests fail on macOS: ACL and extended attribute in the
installer and in the synchronizer. They are skipped on Linux. Separate proofs
also detected xattr loss when updating `AGENTS.md` through the installer and the
catalog through sync in a Linux container, Node 24, and tmpfs. The backup of
`AGENTS.md` also lost the attribute; the proofs do not prove ACLs or other file
systems.
Another strict proof rewrites the backup after its hash check and also fails on
macOS and Linux; the check is not atomic with a concurrent writer.
The reproduction on macOS showed that an ACL denying write can be bypassed by
`rename`: the installer and sync changed the file and lost the ACL, although an
open for writing failed. The `uchg` flag blocked the replacement of the target in
the fixtures, but does not guarantee that there are no other partial changes.
An experimental attempt to copy through descriptors preserved some metadata, but
allowed bypassing the ACL and did not protect publication against an ancestor
swap; it is not an integrated or validated fix.
Six additional regressions, in `init`, `update` with synthetic legacy, and
`sync`, require a refusal related to the target protected by ACL or `uchg` and
compare the observed state at the end. In the initial diagnosis, they failed in
strict mode and were TODO in the default mode. The current fixtures run on macOS.
The snapshot excludes `.agent-tests` and does not detect reverted transient
changes.
An experimental copy opened, without writing, existing files expected to be
updated before the mutations. The six ACL and `uchg` fixtures passed on macOS,
but three historical tests no longer reached the rollback of `0444` files, both
on macOS and on unprivileged Linux. The experiment does not check removals, does
not preserve ACLs or attributes, and does not close races; it was not
integrated. The policy for read-only files and the coverage of rollback tests
need to be reconciled without eliminating the existing proofs.
In another macOS fixture, an ACL that denied only append allowed the probe and
the experimental update, but no longer existed on the resulting file. This does
not prove the behavior of other ACLs or filesystems. Two regressions in the
current product also reproduced this loss in the installer and sync; the native
gate requires preservation or safe refusal before accepting a release.
The logs of the initial diagnosis record the reproduction. The current gate runs
the applicable fixtures and requires the native proofs before the release.
An independent static review of excerpts and of the two specs recommended adding
a negative control to the oracle, testing incomplete backup and records, and
explicitly reconciling the historical contract. These recommendations require
implementation and proof; the review did not run the code or approve the
delivery.

## Documentation impact

Review [installation](../../guides/installation.md),
[troubleshooting](../../guides/troubleshooting.md),
[CLI](../../guides/cli.md),
[direct sync](../../../.pbai4devs/scripts/sync-agents/README.md),
translated messages, and other documents affected by the final contract. Record
the decisions per file in the delivery review; update indexes and roadmap
according to the project flow.

## Dependencies on other specs

- [v0.0.8](../v0.0.8/SPEC.md): the approved historical contract requires
  automatic restore and AC-002 without partial writes, incompatible with this
  proposal.
- [State folder](../state-directory/SPEC.md),
  [safe sync](../safe-synchronization/SPEC.md), and
  [discovery and preservation](../discovery-preservation/SPEC.md): preservation,
  migration, and reconciliation also need to be checked in this change.

### Proposed reconciliation

In the future version that implements and proves this spec, its failure contract
will replace only the automatic restore and the absence of own partial writes
required by v0.0.8. The historical spec remains the record of that version's
contract; this proposal does not yet change the delivered behavior.

The other guarantees continue: preserve human content, index and Git
configuration, `.gitignore`, and collision protection, including with `--force`;
preserve modes and metadata for operations actually supported. Historical tests
that require rollback need new expected results and proofs of preservation and
diagnosis, without removing the coverage of human content.

After a failure, observed human content remains protected, but own state and
migration files may be partial. Do not interpret them as completion.
In successful operations, pruning remains limited to outputs with proven
ownership and state reconciliation remains mandatory. After a failure, do not run
pruning or automatic restore of public paths; reconciliation stays pending review
and explicit resolution.

Before a transition, advise stopping other writers, including old versions and
suspended processes, and reviewing the state. The implementation must block the
mutation when it cannot prove the conditions it requires for a safe transition;
it must not claim universal detection of old writers or that a record on its own
prevents a suspended process from resuming.
The protocol and the form of resolution still need to be defined and tested.

## References and approval

[PRD](../../product/prd.md), [UX/UI](../../product/ux-ui.md), and
[design](../../product/design.md) are listed as approved;
[roadmap](../../product/roadmap.md) records recovery as pending and separates
concurrency during application. The local state in
`.pbai4devs/state/configuration/STATE.md` records preparation and local technical
setup as done, with product failures still open. After fixing the spec path, the
local documentation inspection ended without warnings and with
`scan.complete: true`; the inventory does not replace reading or approval.

This spec is a draft: technical review and decisions remain pending.
The general authorization already granted by the user does not replace proof of
the decisions or change the historical contract on its own.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/conservative-recovery/SPEC.md
[reading-es]: ../../es/specs/conservative-recovery/SPEC.md
