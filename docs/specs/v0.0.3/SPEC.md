---
description: Single source, local outputs, and JavaScript automations.
status: approved
version: 0.0.3
---

# Sources and local generation

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Keep the kit sources in `.pbai4devs` and generate each agent's specific structure
when needed. Derivatives and preferences are local; code, templates, tests, and
documentation stay versioned. Scope authorized in the current request and linked
to the [PRD](../../product/prd.md).

## Contract

- The product, the launcher, the tests, and the automations are in `.pbai4devs`.
  npm metadata, license, documentation, and GitHub integration are at the root.
- Declarative configurations and templates describe names, directories,
  metadata, and client pointers.
- Installation generates only chosen clients, entries, and local indexes.
  Pointers lead to the shared source, without symlinks.
- Outputs and personal state are ignored by Git. `.github/workflows`, issues,
  and human configurations are not confused with agent derivations.
- A `.gitignore` does not control sibling directories. The generator applies
  local Git exclusions; without a repository, it uses a protection in the root
  `.gitignore`.
- Migrating already tracked files requires removing from the index only the
  identified derivatives, preserving the content on disk.
- Human entries are preserved. Old kit blocks are migrated without deleting human
  content outside the block; conflicting changes require review.
- The package remains runnable through `npx`. The launcher accepts Node 18+ and
  prepares Node 24+ for the core when needed. There is no `.sh` or `.ps1`
  bootstrap.
- Without Node/npm, the agent uses the system's native installer; JavaScript
  cannot run before a runtime exists.
- CI separates the full check from the portability tests. The release reuses the
  approved artifact of the same commit, without repeating the packaging.

## Acceptance criteria

| ID | Observable result | Check |
| --- | --- | --- |
| AC-001 | Sources in the hub; no derivative tracked. | Git and inventory |
| AC-002 | Templates generate correct clients and entries. | Generation and npx |
| AC-003 | Derivatives ignored in Git, subfolder, and worktree. | Real Git |
| AC-004 | Migration preserves human content and disk. | Hashes and index |
| AC-005 | Node automations, without shell scripts of our own. | Inventory/runtime |
| AC-006 | npx installs, updates, and syncs the package. | Real tarball |
| AC-007 | CI does not duplicate the full suite in the release. | Workflow/artifact |
| AC-008 | Old runtime recovers with integrity. | Bootstrap and failures |
| AC-009 | Guides, tests, and release reflect the contract. | Lint/review/CI |

## Proofs

Run tests in new and existing directories, with and without Git, in subfolders
and worktrees. Check preserved bytes and ignored paths, not just messages.
Test individual selection and `all`, download/checksum error, tampered package,
wrong artifact source, and local files outside the package.

Results are kept in `.agent-tests/source-only/`; they are not committed. CI must
validate the supported systems with suitable groups, without promising fixed
times. Approval requires independent review and evidence per criterion.

[All specs](../README.md) · [Wiki](../../README.md)

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.3/SPEC.md
[reading-es]: ../../es/specs/v0.0.3/SPEC.md
