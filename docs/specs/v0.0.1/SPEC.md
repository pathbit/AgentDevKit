---
description: Portable CLI and resources of the first AgentDevKit distribution.
status: approved
version: 0.0.1
---

# v0.0.1 distribution

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal and scope

Distribute the independent kit, installable in new and existing projects, as
described in the [PRD](../../product/prd.md), [UX](../../product/ux-ui.md), and
[design](../../product/design.md).
It includes CLI, resources, adapters, languages, and tests. Publishing depends on
the delivery validation; it includes no backend or graphical interface.

## Acceptance criteria

| Criterion | Observable result |
| --- | --- |
| AC-001 | Tarball contains CLI/resources without results, downloads, or secrets. |
| AC-002 | `init` installs in an empty directory and offers next steps. |
| AC-003 | Installation and update preserve existing own content. |
| AC-004 | Repetition is idempotent; simulation does not change the target. |
| AC-005 | PT by default, EN/ES, and persisted language work with valid JSON. |
| AC-006 | Adapters, catalogs, and sync reflect the single source. |
| AC-007 | Project gets guidance without undue product creation. |
| AC-008 | Infrastructure tests and maturity scenarios pass. |

## Check plan

Evidence: `.agent-tests/agentdevkit-v0.0.1/<run>/` and CI reports.
The table defines the proofs; real results are kept in the ignored report of each
run, without versioning approvals or test outputs in this spec.

| Criterion | Method | Requires | Assertion | Evidence |
| --- | --- | --- | --- | --- |
| AC-001 | pack | Node/npm | No extras | pack.json |
| AC-002 | init | Tarball | Resources/next | empty.json |
| AC-003 | init/update | Sentinels | Equal hashes | existing.json |
| AC-004 | repeat/simulate | Target | Idempotent | repeat.json |
| AC-005 | PT/EN/ES | Targets | Language/JSON | languages.json |
| AC-006 | sync/check | Sources | Equal indexes | sync.log |
| AC-007 | next/doctor | Phases | Applicable action | next.json |
| AC-008 | tests/matrix | Kit | Cases passed | matrix.json |

Run `npm test` for distribution and CLI; `npm run test:infra` for the
automations; and the `test-maturity` script for the eight scenarios. The
distribution uses `npm pack` and offline npx on the real tarball. Sentinels are
user files whose content must remain identical after installing and updating.

## Documentation and authorization

PT/EN/ES README, installation, product, and shared guides go along with the CLI.
Scope authorized by the current request to create AgentDevKit.
Retained criteria require a passing proof in the review before finishing the
release.

[All specs](../README.md) · [Wiki](../../README.md)

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.1/SPEC.md
[reading-es]: ../../es/specs/v0.0.1/SPEC.md
