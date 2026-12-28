---
description: Specialists, collaboration, and proofs for software development.
---

# Development ecosystem

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The kit guides teams and agents in architecture, backend, frontend, QA,
security, review, and performance, without determining the project's technology.
The resources are instructions: their existence does not run agents or tools.

## Acceptance criteria

- AC-001: Specialized skills and profiles are discovered by the selected clients
  and point to the shared sources.
- AC-002: The flow distributes independent tasks when subagents are allowed and
  available, defines responsibilities, and integrates the results.
  Without delegation or independent review, it reports the limitation.
- AC-003: The guidance selects real proofs by risk and criterion, including
  failures, accessibility, and adversarial analysis when applicable; it
  distinguishes observed results from checks not run.
- AC-004: Installation preserves configurations, existing content, the Git index,
  and the project's root `.gitignore`.
- AC-005: Documentation and catalogs explain the use of the resources and their
  limits; the source, integration, and distribution checks are run.
- AC-006: The OpenCode V2 review profile denies editing, shell, and delegation in
  the generated frontmatter.

## Check

Run the integration tests and the complete local pipeline. Check the generated
adapters, content preservation, and the result of the independent review. Record
proofs and pending items according to the delivery gate.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/development-ecosystem/SPEC.md
[reading-es]: ../../es/specs/development-ecosystem/SPEC.md
