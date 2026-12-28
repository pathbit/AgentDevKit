---
description: Safe resolution of installation destinations.
---

# Installation destinations

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The installer must keep the requested path and preserve existing projects,
including when it works with temporary directories on macOS.

## Acceptance criteria

- AC-001: Nonexistent destinations preserve all names and their order, including
  when the first component is directly under the root.
- AC-002: The expected system temporary aliases on macOS work for installation
  and query without modifying the index or the project's `.gitignore`.
- AC-003: Destinations that cross human links are refused, including those
  pointed to by environment variables; reserved paths remain protected.
- AC-004: Regression tests, independent review, and CI cover the relevant
  scenarios on Linux, Windows, and macOS.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/target-paths/SPEC.md
[reading-es]: ../../es/specs/target-paths/SPEC.md
