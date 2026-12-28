---
description: Compatibility with public repositories and incremental examples.
status: approved
version: 0.0.13
---

# Real projects and incremental examples

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Validate installation and maintenance of the package at pinned commits of real
projects, preserving their configurations and their Git index. Demonstrate the
product, design, and three specs flow in two new projects, with ignored local
results.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Test the seven repositories, with recorded commits. |
| AC-002 | Test repeated init, update, sync, and preservation in the clones. |
| AC-003 | Protect caches against Git exceptions, preserving text and index. |
| AC-004 | Product and design before the three specs of each new project. |
| AC-005 | Document reproduction, limits, and ignored outputs. |
| AC-006 | Regression tests, package, and independent review pass. |

The compatibility tests do not run or compile the external applications.
Product and review approvals in the examples are simulated. Test code is
versioned; clones, generated projects, and evidence stay out of Git.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/real-projects/SPEC.md
[reading-es]: ../../es/specs/real-projects/SPEC.md
