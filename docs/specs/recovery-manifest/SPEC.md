---
description: Private backup and checkable manifest for conservative recovery.
status: approved
---

# Recovery backup and manifest

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

This isolated component prepares backups of the snapshot provided by the caller
and delivers the manifest hash to the [journal](../disk-journal/SPEC.md). The
user's general authorization covers the increment. It does not change the CLI,
sync, or consumer projects; it does not fix the rollback. The
[PRD](../../product/prd.md), the [experience](../../product/ux-ui.md), the
[design](../../product/design.md), and the [roadmap](../../product/roadmap.md)
remain valid.

## Contract of the original approved increment

The approval status above refers to this contract and to the original acceptance
criteria. The additional implementation described later is under review.

The caller provides a private, trusted, existing, and empty folder and a list of
entries with relative path, action (`create`, `update`, `remove`, `retain`),
previous type (`file`, `directory`, `absent`), mode, and bytes of each file. The
component validates everything before the first write: portable paths with a
conservative check of case and of the `.git` and `.agent-tests` components,
unique entries, coherent types and actions, POSIX modes, bytes without
`SharedArrayBuffer`, and limits of 4,096 entries, 32 MiB per file, 128 MiB in
total, and 4 MiB in the manifest.
Refuse an unknown format or content, without printing names or bytes.
Also refuse reserved characters and names, trailing spaces or dots, and long
components. The case and normalization comparison does not replace a proof of
aliases on each file system and may refuse distinct names.
It rejects the reproduced Unicode aliases for `ß`, sigma, and `ſ`, but does not
implement all of [Unicode case folding][case-folding] or the native comparison of
each volume. The integration must refuse what it cannot validate safely.

Generate exclusive copies in `blobs/`, with numeric names independent of the
project paths. On POSIX, the folder is born with `0700`, subject to `umask`; each
copy is born with up to `0600` and receives mode `0600` before `fsync`. The
original mode stays in the manifest. Sync each copy, the folder, and the manifest
before returning. The canonical UTF-8 manifest contains the paths, actions,
types, modes, sizes, SHA-256 hashes, and copy names. Its full hash, including the
final line break, identifies the content to be given to the journal. Do not
overwrite or remove leftovers after failures.
If sync fails after the manifest is written, it may remain visible and even
checkable despite the error; this does not turn the preparation into success or
prove durability.

A separate check receives the expected hash and rejects truncated, altered, or
non-canonical data, extra entries, links, broad permissions, or unexpected types.
It requires `0700` on `blobs/`, `0600` on the files, and checks size and hash of
the copies, without restoring files.
When Node reports the effective user, the folder and the copies must belong to
that user. Original owner, group, ACLs, extra attributes, dates, and special bits
of the project are not recorded in this component.
The provided mode must be between `0000` and `0777`; if the original has special
bits, the planner must identify them and not discard them silently.
Results and errors do not expose content or names. Reading may update access
metadata. On Windows, preparation and check are refused until real validation;
ACLs, a safe ancestor, and resistance to power outages are not proven by POSIX
bits or by `fsync`.

The component does not read the project or prove that the snapshot is complete,
current, or that files with hardlinks, symbolic links, or special types were
handled safely by the planner. The manifest records actions, but does not contain
the content or hash planned for after the operation. It does not provide
authentication, restore, retention, or data deletion. The check cannot detect a
joint replacement of the manifest and the hash by whoever controls them. The
rechecks detect some changes during reading, but do not make the backup an atomic
view of a directory subject to concurrent writers. Before integration, these
limits, project identification, complete capture, and coordination with old
processes need to be resolved.
The current format refuses a previous file with descendants, including a planned
swap of a file for a directory. A `umask` that removes owner access may prevent
writing and leave a private leftover, which is not removed.

## Implementation under review

On macOS, preparation requires no ACL entries on the root, on `blobs/`, and on
the private files before writing their bytes. The check repeats the inspection on
the manifest and on the copies. A `0700` fixture with an inherited grant was
refused before receiving data. A second fixture confirmed the refusal of a blob
to which an ACL had been added.

On Windows, the caller provides an empty private folder. It may create it with
`createPrivateRecoveryDirectory`, which assigns a protected DACL at exclusive
creation. Preparation checks the DACL of the root and of the `blobs/` folder
before writing the snapshot data. The check also verifies the DACL of the
manifest and of each blob. Both apply the owner, grant, and inheritance policy
described in the journal. Broader permissions or a failure to query the DACL
prevent use of the backup. The original mode provided remains as manifest
metadata. The checked permissions describe the backup storage. Capturing the
project's original ACLs remains outside this format.
[Journal policy](../disk-journal/SPEC.md#implementation-under-review) ·
[Backup implementation](../../../.pbai4devs/scripts/lib/recovery-backup.mjs)

On Windows, the component syncs the bytes of the blobs and the manifest through
a descriptor. The POSIX path also runs `fsync` on the directories. Persistence
of names on Windows after power loss remains without guarantee. The local check
on macOS covered exclusive creation and hash checking. The test that grants read
access to `Everyone` and requires refusal of the backup before writing, plus the
preparation and check cycle in a private folder, still has to be run on Windows.
[Backup
tests](https://github.com/pathbit/AgentDevKit/blob/main/tests/recovery-backup.test.mjs)

The caller can check the backup and give the manifest hash to `begin`.
Manual resolution requires the generation and ID of the pending item and
preserves the manifest, the blobs, and the public files. Integrating these
operations into the CLI and sync and the decision on rollback belong to the scope
of conservative recovery. [Resolution in the journal][journal-resolution] ·
[Integration spec](../conservative-recovery/SPEC.md)

[journal-resolution]: ../disk-journal/SPEC.md#implementation-under-review

## Acceptance criteria

- **AC-001:** Preparing and checking a synthetic snapshot with empty and binary
  files, directories, and absences preserves bytes and modes in the manifest,
  without modifying the public files of the fixture.
- **AC-002:** Invalid entries, collisions, dangerous paths, unsupported formats,
  and limits are refused before writing. Later failures preserve leftovers, do
  not overwrite other files, and do not produce success.
- **AC-003:** Modification, truncation, removal, link, or extra file in the
  backup and an incorrect manifest are detected, without disclosing content.
- **AC-004:** A test associates the checked hash with the journal `begin`; it
  does not claim that the CLI uses this mechanism or that the snapshot is
  complete.
- **AC-005:** Proofs pass on macOS and Linux; real Windows stays unchecked.
  Test code is versioned and evidence is kept in
  `.agent-tests/recovery-manifest/`.

[case-folding]: https://www.unicode.org/faq/casemap_charprop.html

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/recovery-manifest/SPEC.md
[reading-es]: ../../es/specs/recovery-manifest/SPEC.md
