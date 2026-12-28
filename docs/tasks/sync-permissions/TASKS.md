---
description: Tasks of preserving permissions of sync temporary files.
status: in progress
---

# Sync temporary file permissions

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Spec: [sync-permissions](../../specs/sync-permissions/SPEC.md). Release:
pending.

- [x] Reproduce mode `666` on a `600` destination fixture on macOS and Linux.
- [x] Fix the creation of the temporary file without changing the policy for new
  files.
- [x] Prove 26 cases of mode, content, and concurrent checks on macOS and Linux.
  On the baseline, 18 of these cases failed.
- [x] Repeat 12 infrastructure suites on an isolated copy, eight maturity
  scenarios, and preservation tests; record one skipped NTFS case.
- [-] Review the diff and update documentation and evidence.
- [ ] Validate Windows and concurrent recovery before a release.

The proofs are kept in `.agent-tests/sync-permissions/execucao-XZqfCZ/`. The
local candidate package went through six operations on an isolated fixture; this
does not change the published version. The eleven strict preservation tests are
still failing.

[reading-en]: TASKS.md
[reading-pt]: ../../pt-BR/tasks/sync-permissions/TASKS.md
[reading-es]: ../../es/tasks/sync-permissions/TASKS.md
