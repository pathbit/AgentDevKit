---
description: Discovery and documentation of the behavior of an existing system.
status: draft
---

# Document a legacy system

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The team needs to recover knowledge from the code and the tests and record the
result in the documents it already uses. The initial goal decides whether to map
behavior, prepare the environment, or plan an evolution.

## Acceptance criteria

- **AC-001** The `--purpose document` option forwards the documentation purpose.
  `next --intent document` points to the survey and, when installed, the
  responsible skill. Non-interactive execution is still possible.
- **AC-002** The CLI generates a Markdown draft and JSON data before or after
  installing the kit. It records evidence and gaps within search limits. It
  preserves the code, the documents, and the Git state. It respects recovery.
- **AC-003** The skill, the command, and the `documenter` profile reuse native
  documents and templates. A legacy flow is documented with cross-references
  among behavior, code, and tests. Inferences are identified.
- **AC-004** The package goes through resource review, CLI tests, trials in
  existing and new projects, and distribution check.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/legacy-documentation/SPEC.md
[reading-es]: ../../es/specs/legacy-documentation/SPEC.md
