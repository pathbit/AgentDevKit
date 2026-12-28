---
description: Add to existing instructions without replacing human content.
status: approved
version: 0.0.12
---

# Integration without replacement

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> The contract below is historical. The later decision is not to edit
> `.git/info/exclude` or create or change ignores at the root or in the clients.
> Existing ignores in the hub are also preserved. Review of the criteria and
> their validation are pending in the [roadmap](../../product/roadmap.md).
>
> Criterion AC-006 records the TOML integration of earlier versions. Since
> `0.0.36`, the kit no longer creates or renews pointers in `.gemini/`. In the
> [migration][migration], the kit preserves its own content and may remove only
> its proven contribution. `GEMINI.md` stays in Antigravity.

## Goal

When installing, updating, or syncing, add AgentDevKit references to the existing
instruction files. Preserve the user's content, metadata, names, permissions, and
Git index, including in name collisions.

## Contract

- Existing root entries receive a short block; single aliases such as `agents.md`
  are reused without creating a second entry.
- Existing Markdown skills, agents, rules, and commands receive only a reference
  to the hub. Human frontmatter is not replaced.
- Existing Gemini commands receive the reference inside `prompt`, in valid TOML.
  Unsupported syntax is preserved and reported.
- The state records ownership of the block, never of the whole human file.
- Updates preserve human edits outside the block. Ambiguous markers or tampered
  blocks prevent replacement, including with `--force`.
- Removing a managed resource removes only its proven contribution.
- Human files remain subject to the project's own Git choices; the kit ignores
  its derivatives file by file, not the whole client folder.
- Symbolic links are not followed. Configurations outside the scope of
  instructions are not reformatted or merged arbitrarily.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Human root entries receive the reference and keep their bytes. |
| AC-002 | Markdown collisions preserve frontmatter and text, with a single block. |
| AC-003 | Repetitions are idempotent; edits outside the block are preserved. |
| AC-004 | Altered blocks, ambiguities, and links cause no data loss. |
| AC-005 | Removing a block preserves text, permissions, and human index. |
| AC-006 | TOML keeps human semantics and a valid reference in the prompt. |
| AC-007 | Git does not start ignoring human files because of partial ownership. |
| AC-008 | Real package, regressions, maturity, and independent review pass. |

## Validation

Existing fixtures include their own frontmatter, different case, BOM, CRLF, no
final newline, later changes, already staged files, and structured commands. Test
source loss, rollback, `--force`, simulation, `doctor`, `sync --check`, and
installation of the generated package.

Tests are versioned. Backups, snapshots, and reports are ignored in
`.agent-tests/` or `tmp/`; do not change consumer projects in this delivery.

[migration]: ../../guides/installation.md#update-and-choose-agents

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/additive-integration/SPEC.md
[reading-es]: ../../es/specs/additive-integration/SPEC.md
