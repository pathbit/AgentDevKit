---
description: Selective and persistent installation of the agents the project uses.
status: approved
version: 0.0.2
---

# Select agents per project

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Create only the pointers of the chosen agents, keeping the single source in
`.pbai4devs`. The selection works in the terminal, in desktop agents, and in
non-interactive runs. Scope requested and authorized by the user, as described in
the [PRD](../../product/prd.md), [UX](../../product/ux-ui.md), and
[design](../../product/design.md).

## Behavior

- `init --agents codex,claude` installs the selected clients.
- `agents` queries; `agents codex,claude` changes; `agents all` enables all.
- On first interactive use, the CLI asks for language and agents.
- In an application, the agent may gather the choice through chat and pass it to
  the CLI.
- Priority is explicit option, saved choice, and lastly `all`.
- Without an interactive terminal, with `--yes`, `--json`, or `--dry-run`, there
  is no question.
- The selection is persisted in `estado/agentdevkit.json`; `all` keeps its
  meaning of all, including clients added in future versions.
- Updating, syncing, changing language, and querying do not reactivate cleared
  clients. Old states without a selection remain equivalent to `all`.
- Discovery dependencies are included: Codex needs `.agents`, for example. The
  effective folders may be shared between clients.
- Clearing removes only proven own derivatives. Human files remain; changes to
  managed files produce conflicts and a backup.

The hub, scripts, templates, and tools stay complete. Selecting agents does not
install tools, choose the stack, or start the product. It does not include
process detection, global editor configuration, or login in the clients.

## Plan

1. Centralize IDs, aliases, dependencies, and native entries in the adapters.
2. Filter the manifest and persist the choice at installation.
3. Implement query, change, and questions without blocking automations.
4. Remove cleared derivatives with the existing ownership protections.
5. Update the configuration guides and skills; sync the resources.
6. Check selection, migration, preservation, real package, and distribution.

## Acceptance criteria

| ID | Observable result | Proof |
| --- | --- | --- |
| AC-001 | Generates only the chosen clients and their dependencies. | Adapters |
| AC-002 | Explicit choice and interactive question work. | CLI and terminal |
| AC-003 | Without interaction, there is a saved selection or fallback all. | CLI/JSON |
| AC-004 | Update and sync preserve the choice. | CLI and direct script |
| AC-005 | Changing the selection preserves human content. | Hashes and conflicts |
| AC-006 | Input errors and simulation do not change the target. | Negative tests |
| AC-007 | Legacy state and all keep compatibility. | Migration and repetition |
| AC-008 | Real package, guides, and review are checked. | Package, lint, and CI |

Use Node 24/26, empty and existing directories, and installations from the real
tarball. Test the roots, entries, indexes, and `.gitignore`; do not consider only
the success message. Exercise the installed synchronizer without depending on
`src/`.

Test code is versioned. Results and report per criterion are kept in
`.agent-tests/client-selection/<run>/`. File selection does not prove loading in
every application; record separately what was run.

[All specs](../README.md) · [Wiki](../../README.md)

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.2/SPEC.md
[reading-es]: ../../es/specs/v0.0.2/SPEC.md
