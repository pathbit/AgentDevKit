---
description: Preserve the project ignore when installing AgentDevKit.
---

# Project ignore

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> This spec records the historical contract of the release. The later decision is
> not to edit `.git/info/exclude` or create or change ignores at the root or in
> the clients. Existing ignores in the hub are also preserved. The update of the
> criteria and their validation are pending in the
> [roadmap](../../product/roadmap.md).

The root `.gitignore` file belongs to the project. Installation, update, and sync
preserve its bytes, permissions, and state in the Git index, including when an
old kit state records that file.

## Acceptance criteria

- AC-001: The kit does not create, change, remove, or unstage the root
  `.gitignore`.
- AC-002: Derivatives and local artifacts are protected through
  `.git/info/exclude`.
- AC-003: Conflicts with human rules are reported before changes; ambiguous
  exceptions are not considered safe just because the file is absent.
- AC-004: Without Git, installation reports the pending item and advises running
  sync after `git init` and before `git add`.
- AC-005: Human files and existing configurations are preserved.
- AC-006: Installation and update are checked in projects through the package.

## Check

The local exclusion tests cover negations, migration, tracked files, permissions,
and worktrees. The installation and compatibility tests check project
preservation and the behavior with and without Git.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/project-ignore/SPEC.md
[reading-es]: ../../es/specs/project-ignore/SPEC.md
