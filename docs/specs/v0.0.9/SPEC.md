---
description: Coexistence with agents and evolution of existing documentation.
status: approved
version: 0.0.9
---

# Preserve existing agents and documentation

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Install and update AgentDevKit in Zod and in projects with their own agents,
preserving configurations, files, permissions, links, and Git state.
Also guide documentation evolution from the inventory and reading of the existing
materials, without restarting the project. The current request replaces the
conservative block documented in the [previous version](../v0.0.8/SPEC.md).

## Contract

- Treat human symbolic links in entries and clients as preserved paths: do not
  open, cross, convert, overwrite, or adopt them.
- Preserve human agents and skills, including names equal to the kit's and
  during execution with `--force`. Report the preserved paths.
- Generate the available pointers without assigning preserved files to the kit.
  In Zod, keep `.codex/skills` and also use `.agents/skills` for Codex.
- Keep strict validation in sources, state, tools, Git, and paths previously
  belonging to the kit. A link cannot hide a managed change.
- Keep the same contracts in the CLI and in the installed synchronizer.
- Before editing documents, inventory and read the existing ones. Reuse paths,
  sections, and decisions; templates guide only gaps.
- Organize through indexes and links, without deleting, moving, or replacing
  documents. In new projects, do not invent product or approval without answers.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Internal, external, and broken human links remain intact. |
| AC-002 | Preexisting skills, agents, and configurations are preserved. |
| AC-003 | Managed paths refuse links without external writes. |
| AC-004 | Init, update, doctor, and sync are consistent and idempotent. |
| AC-005 | Zod, Express, and Chi pass the package matrix, preserving Git. |
| AC-006 | Regressions, documentation, CI, and public package are checked. |
| AC-007 | Inventory detects real documentation without changing files. |
| AC-008 | Skills require reading and an additive plan before the templates. |
| AC-009 | Documentation exercises preserve content and files outside the plan. |
| AC-010 | Empty project receives the kit without invented product documents. |

## Validation

Run regression tests for links and collisions, including `--force`, path
replacement after the plan, and change of client selection.
Run the full pipeline, maturity, and OSS matrix with the candidate TGZ; repeat
the matrix with the published package. Compare bytes, types, modes, link
destinations, staging, and Git configuration in the clones.
Also run the installed inventory and the documentation flow in real clones: plan
per file, fact-based addition, new index, and review. Keep this proof separate
from simple installation and from harness fixtures; do not attribute automatic
content generation or product approvals to the package.

Clones and evidence are ignored in `tmp/` and `.agent-tests/`.
The scope is the kit and its documentation flow; do not claim that the cloned
applications were run.

## Affected documentation

Update installation, CLI, recovery, resources, sync, tests, changelog, and
indexes. Preserve the old specs as history.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.9/SPEC.md
[reading-es]: ../../es/specs/v0.0.9/SPEC.md
