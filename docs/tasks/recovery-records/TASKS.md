---
description: Tasks of the recovery record validation component.
status: in progress
---

# Recovery records

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Spec: [recovery-records](../../specs/recovery-records/SPEC.md).
Release: pending.

- [x] Define format and limits of the immutable records.
- [x] Implement and test the pure validator on macOS and Linux, including a
  synthetic history of a thousand operations and corrupted entries.
- [x] Check concurrent exclusive creation on the local file system.
- [-] Review the diff and validate the component on Windows.
- [-] Classify commands for the future barrier: the isolated component covers CLI
  options, but does not block mutations or classify direct sync.
- [ ] Integrate publishing, safe reading, backup, and blocking into the CLI and
  sync.
- [ ] Fix and prove the eleven strict recovery and cleanup scenarios.

Local evidence: `.agent-tests/recovery-records/prova-5bq7Fj/`.
The local tests do not prove behavior on network file systems.

[reading-en]: TASKS.md
[reading-pt]: ../../pt-BR/tasks/recovery-records/TASKS.md
[reading-es]: ../../es/tasks/recovery-records/TASKS.md
