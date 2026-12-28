---
description: English name for the shared state folder.
---

# State folder

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The first-level folder changes from `.pbai4devs/estado` to `.pbai4devs/state`.
It holds installation and configuration state, not conversation memory. The
internal names stay the same.

## Acceptance criteria

- AC-001: New installations use `state`, and resources, documentation,
  exclusions, and package point to it, without exposing local state in the
  package or in Git.
- AC-002: Updating old installations preserves selection, language, decisions,
  human content, and permissions; conflicts and unsafe links do not cause loss or
  silent overwriting.
- AC-003: Simulation, repetition, failures, and recovery preserve files, Git
  index, and the project's `.gitignore`. Independent scripts identify old and new
  installations consistently.
- AC-004: Local tests, CI on Linux, Windows, and macOS, and independent review
  check the behavior and limits of the migration.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/state-directory/SPEC.md
[reading-es]: ../../es/specs/state-directory/SPEC.md
