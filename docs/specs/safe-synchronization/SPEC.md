---
description: Safe sync with the project's own resources and changes.
---

# Safe sync

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Projects may have their own files and resources beyond the package's. The
commands must preserve that content when installing, updating, and syncing.

## Acceptance criteria

- AC-001: Human or modified resources in the hub and in the clients are
  preserved, including in collisions and with `--force`.
- AC-002: Cleanup removes only obsolete outputs with proven ownership;
  additional folders and files of the team are not removed.
- AC-003: Diverging content staged in the index is not discarded by sync; the
  root `.gitignore` and human data are preserved.
- AC-004: `init`, `update`, `sync`, queries, and options are documented with
  their effects on files, backups, client selection, and Git.
- AC-005: Tests exercise existing installations, obsolescence, collisions,
  repeated execution, Git, and failures; CI covers Linux, Windows, and macOS.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/safe-synchronization/SPEC.md
[reading-es]: ../../es/specs/safe-synchronization/SPEC.md
