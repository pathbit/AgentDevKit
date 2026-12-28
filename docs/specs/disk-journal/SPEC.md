---
description: Exclusive publishing of recovery records in a prepared private directory.
status: approved
---

# Recovery journal on disk

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

This increment implements an isolated component to publish and inspect the
[recovery records](../recovery-records/SPEC.md). It does not connect it to the
CLI, to sync, or to the consumer project, and it does not fix the rollback. The
user's general authorization covers the increment.
[Product](../../product/prd.md), [experience](../../product/ux-ui.md),
[design](../../product/design.md), and [roadmap](../../product/roadmap.md)
remain valid.

## Contract

The approval status above refers to this contract and to the original acceptance
criteria. The additional implementation described later is under review.

The caller provides an already prepared, private, and trusted storage directory,
containing only the `records` and `staging` folders. The module does not create
these folders, does not remove content, and does not interpret missing
directories as an empty journal. Unexpected entries in `records`, links, special
files, incomplete records, pending states, and read failures prevent a new
reservation. The inspection returns distinct states and does not change files.
On POSIX, the directories must belong to the effective UID, without group/other
permissions or special bits. The records must also belong to that UID and have
mode `0400`; their observable properties are compared during reading. These
checks do not prove the absence of ACLs or prevent a swap after the last query.

To reserve a generation, inspect records and publish `claim` under the canonical
name of the next generation with an exclusive hardlink. Generate bytes in an
exclusive file in `staging`, created with mode `0600` subject to `umask`, make it
read-only, and sync it before publication. Before chaining another record, sync
the previous observed record and its directory. Right after publication, sync the
records directory; any failure is reported. The `staging` folder preserves the
source files, including error leftovers; none is deleted automatically and its
size is not limited yet. `begin` and `done` follow the same procedure, requiring
the operation ID and the previous phase. The caller provides the manifest hash:
the module does not check the manifest or the backup. Do not implement resolution
or compaction in this increment.

A `claim` or `begin` without a terminal keeps the operation pending. Exclusive
publication decides the dispute between cooperative processes; a `ready` state
read before the dispute does not on its own authorize a change. The limit of
records and bytes needs to reserve space for the three records before accepting
a claim. `E_RECOVERY_BUSY` records `EEXIST` on publication; it does not prove
who created the name. `E_RECOVERY_UNCERTAIN` reports generation, ID, and type
when publication may have happened, without claiming that it did; earlier
failures return an I/O error. Read failure, invalid record, and wrong phase are
distinct. Errors must not disclose the content of records or user files. Reading
may update file system access metadata. Concurrent changes to the inode or an
incomplete listing may produce a temporary invalid result. Unexpected exceptions
during reading are also classified as an invalid journal; the result does not
identify their cause. The ID is visible in the inspection: it is not a secret or
proof that whoever calls `begin` or `done` is the process that reserved the
operation.

The module assumes that no external writer modifies or hides the records and that
the provided directory is the correct one and stays safe. Ancestor links,
concurrent directory swaps, ACLs, and the physical completeness of the listing
are not guaranteed by this increment. The absence of a whole tail, written by old
versions or removed externally, is not detectable by hash. A sync failure after
publication may leave the record visible despite the error; the result must be
inspected. `fsync` does not prove resistance to power loss, and exclusive
hardlinks may be incompatible with file or network systems. On Windows, mutating
operations return `E_RECOVERY_UNSUPPORTED` before accessing the journal; ACLs and
future support require specific proof. In the prototype, an `fsync` failure after
publishing `done` may return `E_RECOVERY_UNCERTAIN` while the query returns
`ready`. That status does not authorize integrating the journal into the product:
repeating `fsync` of the receipt or checking only the backup does not prove that
the changes finished.
The preparation file and the published record are names for the same inode;
read-only reduces accidental changes, but does not prevent editing by the owner.

Before integration, location and link to the project, safe creation, complete
backups and manifest, retention, explicit resolution, diagnosis, command
classification, and reconciliation of the historical contract are still missing.
Resolution must compete for a terminal that is mutually exclusive with `done` and
consider suspended writers: merely inserting a resolution record does not stop an
old process from changing files again. There is no such block or recovery
procedure in this component.

## Implementation under review

After stopping the writers and reviewing the project state, the operator can
record the resolution of the pending item. `resolveRecovery(root, generation,
id)` queries the current generation and requires an exact match of both
identifiers. It accepts the `claim` and `begin` phases and publishes a `resolved`
receipt in the existing format, with the hash of the `claim` and the hash of the
`begin` when present. The chain inspection recognizes the resolution and allows
the next reservation. The public files, the backup, and the previous records stay
available for review.
[Journal implementation](../../../.pbai4devs/scripts/lib/recovery-store.mjs)

A mismatched ID or generation and an invalid journal block the resolution. An
error that leaves the receipt publication uncertain requires a new inspection.
The exclusivity of the `resolved` name prevents overwriting another receipt of
that type. Since `done` has a distinct name, shutting down the writers is also
necessary to prevent an old operation from continuing. The presence of both
terminals invalidates the chain and blocks new reservations.

On macOS, besides mode and owner, the component requires a successful ACL query
with no entries on the private directories, records, and preparation file before
writing its bytes. An inherited ACL, even in a `0700` folder, blocks the
operation. The local test confirmed the refusal before publishing a `claim` and
after adding an ACL to a record.
[Privacy tests](https://github.com/pathbit/AgentDevKit/blob/main/tests/recovery-backup.test.mjs)

On Windows, `createPrivateRecoveryDirectory` uses the system's Windows PowerShell
and `CreateDirectoryW` to exclusively create a folder with a protected DACL.
Creation reports `EEXIST` when the name is already taken. The journal checks the
root, `staging`, `records`, and the record files. The policy accepts as owner the
current user, SYSTEM, or the local Administrators group. It accepts only simple
grants to these identities and requires full control for the current user,
inheritable by files and subfolders in the case of directories. Reparse points,
broader grants, and query failures prevent use.
[Privacy policy implementation](../../../.pbai4devs/scripts/lib/recovery-privacy.mjs)

Windows syncs the file bytes through a writable descriptor and publishes the
record by exclusive hardlink. The directory entry is outside this `fsync`, so
visibility after the process ends does not demonstrate persistence of the name
after a power outage. The check on macOS covered resolution in both phases, an
invalid receipt, and repetition after a write failure. The tests still have to be
run on real Windows to check DACLs, exclusive creation, and journal transitions
on that platform. Integration with the product commands and the rollback contract
are separate work.
[Journal tests][journal-tests] ·
[Conservative recovery](../conservative-recovery/SPEC.md)

## Acceptance criteria

- **AC-001:** Inspection distinguishes empty, pending, done, and invalid data,
  without following links in the records or exceeding the limits of the pure
  validator.
- **AC-002:** Claim, begin, and done form a chained sequence; invalid phase, ID,
  limits, and collisions are refused without modifying existing records.
- **AC-003:** Real processes compete for the same claim: only one wins.
  Termination after the claim keeps a recognizable pending item in a new run.
- **AC-004:** Failures injected before and after the hardlink keep records and
  leftovers for inspection and do not modify public files of the fixture.
- **AC-005:** Proofs pass on macOS and Linux; Windows is recorded as unchecked
  until a real test. Results in `.agent-tests/disk-journal/`.

The tests do not approve integration, recovery of real projects, or a release.

[journal-tests]: https://github.com/pathbit/AgentDevKit/blob/main/tests/recovery-store.test.mjs

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/disk-journal/SPEC.md
[reading-es]: ../../es/specs/disk-journal/SPEC.md
