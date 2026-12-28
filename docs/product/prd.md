---
description: Requirements of the portable AgentDevKit distribution.
status: approved
version: 0.0.12
---

# AgentDevKit PRD

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Problem and audience

Developers need to reuse agent instructions across projects and clients without
copying diverging procedures, losing local configurations, or starting code
before defining the product.

AgentDevKit serves people and teams who use development agents in new or existing
projects. The first delivery distributes the kit already extracted from the
source project as an independent product.

## Requirements

| ID | Expected result |
| --- | --- |
| FR-001 | Install and update a single `.pbai4devs` source. |
| FR-002 | Generate entries according to each client's native discovery. |
| FR-003 | Preserve existing code, documents, configurations, and data. |
| FR-004 | Offer a Node 24+ CLI with a persisted language: EN by default on new installations, PT and ES. |
| FR-005 | Show state, pending items, and next steps in each result. |
| FR-006 | Follow preparation, product, design, configuration, specs, and review. |
| FR-007 | Distribute tests/templates without results, secrets, or downloads. |
| FR-008 | Validate the local package and prepare the versioned v0.0.1 release. |
| FR-009 | Select agents and create only their necessary pointers. |
| FR-010 | Reuse the selection and change it without losing your own files. |
| FR-011 | Version the sources; keep derivations and preferences local. |
| FR-012 | Generate native layouts from configurations and templates. |
| FR-013 | Use JavaScript/Node in the automations and keep distribution through npx. |
| FR-014 | Reuse the checked package in the release, without duplicating CI. |
| FR-015 | Publish to public npm, installable through npx without authentication. |
| FR-016 | Organize code and tests in `src/` and `tests/`, at the root. |
| FR-017 | Generate isolated examples reachable through documented commands. |
| FR-018 | Publish PathBit authorship, keywords, and MIT license on npm. |
| FR-019 | Show a readable README on npm without changing the source Markdown. |
| FR-020 | Take the kit license to the hub without changing the project license. |
| FR-021 | Inventory existing documents before proposing changes. |
| FR-022 | Add to documentation without replacing files with templates. |
| FR-023 | Prove the documentation flow in real projects and in an empty project. |
| FR-024 | Include security procedures in kit installations. |
| FR-025 | Compose deliveries with agents, skills, commands, scripts, and rules. |
| FR-026 | Audit locally with OSS tools and reports without secrets. |
| FR-027 | Add to existing instructions without replacing human content. |

Repeated runs must be idempotent; the CLI offers simulation and JSON. The
instructions remain concise, with optional details in references. In interactive
setup, the user chooses their agents. In automations, the explicit option or the
saved choice guides the installer. In this PRD's version, the absence of a choice
selected all clients for compatibility. The [installation guide][install]
documents the current and migration defaults.

## Limits and success

The kit does not define the projects' stack, does not publish automatically, does
not create PRD/specs without discovery, and does not prove loading by the client
just by generating files. It does not copy real product documents to the target
project.

The delivery requires tests of empty and existing projects, file preservation,
update, languages, catalogs, and distribution without local artifacts.
The distribution acceptance criteria are in the
[initial spec](../specs/v0.0.1/SPEC.md); the
[selection spec](../specs/v0.0.2/SPEC.md) details installation by agent.
[Spec v0.0.6](../specs/v0.0.6/SPEC.md) covers the public presentation, the
distributed license, and the checked update of the source project.

## Authorization

Scope authorized by the explicit request to create AgentDevKit. This state
records accepted requirements; tests and publishing have their own validation and
are not considered done because of this approval.

[Wiki](../README.md) · [Design](design.md) ·
[Usage flow](../guides/workflow.md)

[install]: ../guides/installation.md#options-and-verification

[reading-en]: prd.md
[reading-pt]: ../pt-BR/product/prd.md
[reading-es]: ../es/product/prd.md
