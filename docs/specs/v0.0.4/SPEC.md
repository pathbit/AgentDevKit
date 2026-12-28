---
description: Standard repository structure, examples, and simple automations.
status: approved
version: 0.0.4
---

# Standard structure and examples

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Organize the repository so that a person can find the code, try the agents, and
check a change through npm commands.
Scope requested by the user: code and tests at the root, examples in their own
folder, and clear automations. General approval and execution already
authorized.

Dependencies: [v0.0.3](../v0.0.3/SPEC.md) and
[GitHub Packages](../github-packages/SPEC.md). The [PRD](../../product/prd.md),
the [design](../../product/design.md), and the [UX](../../product/ux-ui.md)
still apply.

## Contract

- Code in `src/`, launcher in `bin/`, tests in `tests/`, and publishing in
  `scripts/release/`. `.pbai4devs` keeps the portable agent resources.
- `examples/` contains the versioned guide. The generator produces eight
  scenarios in `examples/generated/`, with the client directories and a current
  report.
- Preparation must work without agent folders previously generated at the root.
  Preparing again invalidates old results with valid ownership.
- Do not remove human files. Only identified generated demos may leave the root,
  with a local backup. Real workflows stay in `.github`.
- Keep npm/npx, installation, update, client choice, and preservation of the
  consumer project. Do not copy the kit code into the served application.
- Adapt build, tests, CI, and publishing without duplicating the matrix. Releases
  and GitHub Packages use the same approved bytes.
- Keep short guides per task, without new frameworks, dependencies, or services
  the CLI does not use.

## Acceptance criteria

| ID | Result | Proof |
| --- | --- | --- |
| AC-001 | Code and tests in the root folders. | Inventory and imports. |
| AC-002 | npm commands and package stay functional. | CLI and real TGZ. |
| AC-003 | Complete examples generated from a clean source. | Eight scenarios. |
| AC-004 | Current reports and human content preserved. | Negative tests. |
| AC-005 | Upgrade keeps projects and previous versions. | Real migration. |
| AC-006 | Outputs do not go into Git or the package. | Git and inventory. |
| AC-007 | Publishing preserves the distribution. | Tests and Actions. |
| AC-008 | Guides and references follow the new structure. | Lint and review. |

Evidence in `.agent-tests/standard-layout/`, outside version control. Web/desktop
tests do not apply: this delivery changes the CLI, files, and automations.

[Development](../../maintainers/development.md) · [Specs](../README.md)

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.4/SPEC.md
[reading-es]: ../../es/specs/v0.0.4/SPEC.md
