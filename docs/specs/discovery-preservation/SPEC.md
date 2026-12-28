---
description: Skill discovery and preservation in existing projects.
---

# Discovery and preservation

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The integrations must make the resources available without duplicating generated
skills for Codex and without replacing the project's own configurations or
changes.

## Acceptance criteria

- AC-001: Codex discovers each skill on the main route; alternative routes are
  used per resource when necessary, and conflicts are reported.
- AC-002: `init`, `update`, and `sync` preserve human content, Git index, and the
  root `.gitignore`; cleanup requires proven ownership.
- AC-003: Independent sync and update reconcile the state, preserving additional
  fields and flagging inconsistencies.
- AC-004: Scripts identify their main execution by real paths or aliases, without
  running again when imported.
- AC-005: The maturity examples also work from the distributed package,
  preserving source files and earlier examples.
- AC-006: Tests cover client combinations and existing projects; results, clones,
  and generated projects are ignored or outside the repository.

Discovery and structural validation do not demonstrate full execution of all
skills and profiles in each client. Record the limits of the proofs performed.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/discovery-preservation/SPEC.md
[reading-es]: ../../es/specs/discovery-preservation/SPEC.md
