---
description: Preservation of the scope of rules generated for Claude Code.
status: draft
---

# Rule scope in Claude Code

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Prevent conditional rules of the hub from being loaded globally in Claude and
keep human rules, the Git index, and existing configurations intact.

## Functional requirements

- `always_on` can be generated into `.claude/rules` as a global rule.
- `glob` requires an explicit and syntactically supported Claude `paths` scope to
  generate a path rule. Without that metadata, keep explicit reading.
  Even with it, do not presume the glob is equivalent across clients.
- `manual` and `model_decision` have no proven automatic equivalent in Claude.
  Keep explicit access without creating them as global rules.
- The same decision applies to automatic generations and explicit native entries.
  Invalid or ambiguous metadata must not result in a global rule.
- Preserve human rules and incompatible or ambiguous frontmatter, including with
  `--force`. Content identity does not prove ownership.
- When migrating an old reference, preserve paths without proven ownership or
  integrity and block removal of tracked or staged content. A byte hash on its
  own proves neither ownership nor metadata preservation: identical substitutes
  and changes of mode or attributes may be human. Without enough proof, preserve
  and ask for review.
  An old reference that is human, modified, or without ownership and may still
  load globally must produce a conflict: `--check` and JSON must not report
  success, nor must the operation apply unsafe partial changes.
  Clearing Claude may preserve these rules and complete the selection, as long as
  it warns that they may still be active and keeps the check diagnostics not
  passing until the situation is resolved.
- `init`, `update`, agent selection, `sync`, and `--check` must apply the same
  contract, without changing Git configuration, index, or project ignores. This
  includes direct execution of the sync script: a `--check` must not declare
  success if preserved Claude rules may still be active. A boundary that prevents
  inspecting `.claude/rules` must also be flagged when the catalog contains only
  global rules.
  The inspection must consider subfolders that Claude loads even when their names
  normally indicate a cache; do not discard records of legacy rules without
  resolving their preservation and possible loading.

## Non-functional requirements

Keep pointers small and without symbolic links. `--check` is read-only. Errors
must identify the path and the action needed, without exposing private content.
The tests and fixtures are versioned; their outputs are not.

## Scope and limits

The change covers destination, frontmatter, manifest, state, catalog, and
migration of Claude rules. The Copilot policy must be preserved and tested. It
does not presume that globs are equivalent between Claude and Antigravity or that
a Markdown link is loaded automatically. It does not promise atomicity under
concurrent editing: that limitation is handled in
[conservative recovery](../conservative-recovery/SPEC.md).

## Technical constraints

Claude interprets `paths` and may load a rule without scope when the YAML is
invalid. Use validated serialization and fail before changing the destination in
unsupported cases. The planner in
`.pbai4devs/scripts/lib/claude-rule-scope.mjs` accepts a subset of YAML and is
integrated into the local sync. The implementation and its migration still depend
on the pending checks below, including concurrency and Windows.

## Acceptance criteria and check

The proposed evidence is kept in `.agent-tests/claude-rule-scope/`; all criteria
are pending and require independent execution and review.

- **AC-001 — pending:** With Node 24+, run the planner and integration tests. On
  synthetic rules and YAML, invalid triggers and metadata do not widen scope,
  including in `nativo` lines of the manifest. Manual references, by decision, or
  without `paths` do not go into `.claude/rules`. Evidence: `planejamento.log`.
- **AC-002 — pending:** With Git and fixtures with human and staged content, run
  `init`, `update`, `agents`, and `sync` and compare human data, index,
  configuration, `.git/info/exclude`, and ignores byte by byte. Include
  identical or merged human content, staged change and deletion, links, and
  aliases. Evidence: `preservacao.log`.
- **AC-003 — pending:** On fixtures with own, human, edited, and staged
  references, the migration tests remove only own references that are intact and
  untracked, with proven ownership and metadata; other cases are preserved and
  flagged, including after clearing Claude. Include a substitute with identical
  bytes and changes of mode and attributes. Check destinations, state, catalog,
  and manifest. Evidence: `migracao.log`.
- **AC-004 — pending:** With Claude available and an isolated fixture, record
  `InstructionsLoaded` for a reference generated by the installer: it loads on
  the matching file, without loading at startup or out of scope. Check the
  reading of the source separately. Evidence: `claude.json`.
- **AC-005 — pending:** With Claude, Copilot, and Antigravity selections, the
  adapter tests and mixed fixtures do not widen scope or declare unproven
  equivalence. Evidence: `clientes.log`.
- **AC-006 — pending:** On macOS, Linux, and Windows, run the applicable failure
  and concurrency tests and record platform limitations. Assertion: no pending
  item is counted as passed. Evidence: `plataformas.log`.

The `tests/claude-rule-scope.test.mjs` and
`tests/claude-rule-scope-integration.test.mjs` tests cover the planner and direct
sync; `tests/claude-rule-cli.test.mjs` covers CLI entries. With Claude Code
2.1.322, a `glob` rule generated by the integrated sync was loaded only for the
matching file; explicit reading of the source was checked in a separate session.
This does not prove automatic reading of the source, generation by the installer,
the other criteria, or equivalence with Antigravity.
In another fixture, `InstructionsLoaded` recorded at startup both a legacy
`always_on` reference and a `model_decision` one, both without `paths`. The
source read events appeared only when requested in a separate session; the
absence of `Read` does not rule out internal access. The proof used a sandbox on
macOS, with one session per condition, and does not demonstrate obedience or
determinism.

## Documentation impact

Update compatibility, resource and CLI guides, indexes, and migration guidance
according to the final behavior. Explain explicit read references and pending
items for old files without proven ownership.

## Dependencies on other specs

Check [safe sync](../safe-synchronization/SPEC.md),
[discovery and preservation](../discovery-preservation/SPEC.md), and
[conservative recovery](../conservative-recovery/SPEC.md).

## References and approval

[PRD](../../product/prd.md), [UX/UI](../../product/ux-ui.md),
[design](../../product/design.md), [roadmap](../../product/roadmap.md), and
the local state in `.pbai4devs/state/configuration/STATE.md`.

Primary sources: [Claude rules](https://code.claude.com/docs/en/memory) and
[Antigravity rules](https://antigravity.google/docs/rules/).
The user authorized the improvements; the technical review, the exact destination
of the fallback, and the migration details still need to be finished before
delivery.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/claude-rule-scope/SPEC.md
[reading-es]: ../../es/specs/claude-rule-scope/SPEC.md
