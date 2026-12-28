---
description: Local client exclusion with an explicit project choice.
---

# Client ignore

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> This spec records the historical contract of the release. The later decision is
> not to edit `.git/info/exclude` or create or change ignores at the root or in
> the clients. Existing ignores in the hub are also preserved, even if some files
> become visible. Review and validation are pending in the
> [roadmap](../../product/roadmap.md).

Git does not apply `../` in the hub `.gitignore` to sibling folders. The kit uses
local Git exclusions and the project chooses exceptions in its `.gitignore`.

## Acceptance criteria

- AC-001: Client folders are ignored by default in Git repositories, without
  modifying the root `.gitignore`.
- AC-002: A literal root exception, such as `!/.claude/`, allows versioning the
  client and stays valid after installation, update, and sync.
- AC-003: Credentials and artifacts remain protected; unsafe exceptions are
  reported before any change.
- AC-004: Human files and the Git index, including staged changes, are preserved.
  Already tracked files stay tracked.
- AC-005: Documentation and tests explain and check precedence, limits, clones,
  shared clients, scenarios without Git, and supported systems.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/client-ignore/SPEC.md
[reading-es]: ../../es/specs/client-ignore/SPEC.md
