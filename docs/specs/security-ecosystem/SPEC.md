---
description: Integrated agentic resources and local security checks.
status: approved
version: 0.0.11
---

# Local security ecosystem

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Install security procedures with the kit and connect skills, commands, agents,
rules, scripts, and tools in complete flows. Document the responsibility of each
resource and use local open source analysis, without a mandatory account or
payment. Update talquee-ai-router through npm to 0.0.10, preserving its content
and configuration.

## Contract

- Skills explain procedures; agents take on a task and its delivery.
- Commands organize inputs and stages; scripts run deterministic actions.
- Rules guide contexts; tools provide local capabilities.
- Installation includes security sources and pointers of the chosen clients.
- Scanners are installed explicitly, without starting services.
- Public downloads are separated from offline analysis, with pins and integrity.
- Absence of a tool, database, or proof never equals a passed audit.
- Secrets, code, and reports stay local.
- Scanners do not replace authorization, isolation, and business rule tests.
- Preserve history and customizations in both repositories.
- Distribute the new resources in 0.0.11, keeping the router pinned at 0.0.10.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Installation includes security skills, rules, commands, and profiles. |
| AC-002 | Docs explain connected components and flows, with use cases. |
| AC-003 | Three OSS scanners install, update, and check the local pins. |
| AC-004 | Offline audit detects unsafe fixtures and tells failures apart. |
| AC-005 | Reports do not expose secrets and stay ignored by Git. |
| AC-006 | Curation records sources, licenses, limits, and article corrections. |
| AC-007 | Router at 0.0.10 preserves files, index, language, and clients. |
| AC-008 | Regressions, real package, mirrors, and independent review pass. |

## Validation

Check creation and discovery of resources in new and existing installations.
Run real scanners against safe and unsafe local cases, with controlled databases
and without calls to analysis services. Test downloads, hashes, links, rollback,
missing data, scanner errors, and redacted outputs. Compare router snapshots
before and after the update through npm.

Test code is versioned; databases, binaries, reports, and snapshots are kept in
`.agent-tests/`, `.local/`, or `tmp/`, ignored by Git.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/security-ecosystem/SPEC.md
[reading-es]: ../../es/specs/security-ecosystem/SPEC.md
