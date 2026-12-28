---
description: Checked fixes to preservation, transactions, and CLI interface.
status: approved
version: 0.0.8
---

# Preservation and deeper validation

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal and authorization

Meet the request for a deep review, fixing proven failures and publishing a new
stable version after validation. This stage continues the
[PRD](../../product/prd.md), the [design](../../product/design.md), and the
[tests in real projects](../v0.0.7/SPEC.md).

## Contract

- Do not delete or overwrite human files because of the look of their Markdown.
  Require proven ownership for automatic cleanup of pointers.
- Refuse known conflicts before writing. On later failures, restore own changes
  without replacing concurrent human edits.
- Preserve permissions on update, backup, and rollback, including on read-only
  files when the system allows the operation.
- Refuse symbolic components in local tool paths, including after external
  operations, before writing or confirming an installation.
- Preserve arguments in full after `tools ... --`; help and version do not
  require a valid project directory.
- Check existing artifacts and literal exceptions beyond the sample names,
  without reading ignores of sibling projects or removing human files from the
  index.
- Keep the refusal of Zod's incompatible symbolic links; do not turn this
  documented block into a successful installation.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Human Markdown is preserved; cleanup uses proven ownership. |
| AC-002 | Failures leave no partial own writes or permission changes. |
| AC-003 | Manager does not write outside the installation via symbolic links. |
| AC-004 | CLI forwards arguments; help works without a project. |
| AC-005 | Ignore protects artifacts without invading sibling projects. |
| AC-006 | Regressions, public package, and router update are checked. |

## Check

For AC-001 to AC-005, keep previous reproductions and regression tests that fail
before the fix, with assertions on content, mode, state, and Git.
Run the relevant tests on Node 24/26 and review the diffs independently.
Platform limitations must be explicit.

For AC-006, run the full pipeline, maturity scenarios, and the OSS matrix of the
generated package. Confirm on Linux, macOS, and Windows CI; publish the same
TGZ, compare checksum, and repeat the public consumption. Update the router with
preview, backup, diagnosis, and comparison against the baseline, preserving the
existing index.

Tests and fixtures are versioned. Clones and proofs are kept in `tmp/` and the
review record in `.agent-tests/`. Do not promise universal absence of bugs.

## Affected documentation

Update CLI reference, installation, tools, changelog, README, roadmap, and
indexes. Do not create product documents in consumer projects.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.8/SPEC.md
[reading-es]: ../../es/specs/v0.0.8/SPEC.md
