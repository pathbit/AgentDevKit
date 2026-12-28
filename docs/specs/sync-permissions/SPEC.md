---
description: Preserve permissions while creating sync temporary files.
status: approved
---

# Sync temporary file permissions

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The synchronizer may create a temporary file with broader permissions than the
existing file before applying its mode. The general authorization for
improvements already granted by the user covers this fix. This increment
complements the [preservation spec](../v0.0.8/SPEC.md), without replacing its
rollback contract. Product and architecture remain those of the
[PRD](../../product/prd.md), [UX](../../product/ux-ui.md), and
[design](../../product/design.md).

## Scope

On POSIX, when updating an existing regular file, create the temporary file with
the observed mode of the destination, subject to the system creation mask, before
writing content; then restore the existing mode as today. New files and Windows
keep the previous creation method; the new consistency check also applies to
Windows and still needs real proof. Do not query or change `process.umask()` in
the implementation: querying without an argument has a race risk according to the
[Node documentation](https://nodejs.org/api/process.html#processumask).
If a removal or mode change is observed in the check before creating the
temporary file, refuse the operation. This does not close the window after that
check.

This does not guarantee ACLs, owner, group, special bits, extended attributes, or
secrecy on Windows, nor does it solve concurrent swaps during application,
cleanup, or rollback. The mode may change again after the check.
[Conservative recovery](../conservative-recovery/SPEC.md) remains separate and
pending; do not publish while its strict tests fail.

## Acceptance criteria

- **AC-001:** On macOS and Linux, with a permissive `umask`, the temporary file
  of a `600` destination does not grant access to group or others at the moment
  of creation. The synthetic fixture in `tests/sync-temporary-privacy.test.mjs`
  must fail before and pass after. Keep output in
  `.agent-tests/sync-permissions/`.
- **AC-002:** Existing modes `400`, `444`, `600`, `640`, and `644` are preserved
  after sync, with masks `000`, `002`, `022`, and `077`. A new file keeps the
  modes resulting from the same masks. Test with isolated fixtures; check bytes
  and do not depend only on options passed to `writeFileSync`.
- **AC-003:** Sync and preservation tests pass without changing human files, Git
  index, or ignores of the fixtures. Rerun `test-infrastructure` and
  `test-maturity`; record commands, failures, and limits.
- **AC-004:** The Windows test does not interpret POSIX bits as proof of ACL.
  Validate operation and preservation in the Windows matrix before publishing;
  until then, record as unchecked.

## Delivery

Update the [roadmap](../../product/roadmap.md), tests, and documentation of
limits; record proofs and independent review. The release version has not been
chosen yet. The isolated fix does not complete the other requirements of the goal
or authorize a partial publication.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/sync-permissions/SPEC.md
[reading-es]: ../../es/specs/sync-permissions/SPEC.md
