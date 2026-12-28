---
description: Verifiable increments of AgentDevKit.
---

# Specs

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

- [v0.0.1](v0.0.1/SPEC.md): first independent distribution.
- [v0.0.2](v0.0.2/SPEC.md): persistent agent selection per project.
- [v0.0.3](v0.0.3/SPEC.md): sources, local outputs, and Node automations.
- [GitHub Packages](github-packages/SPEC.md): npm package installable via npx.
- [v0.0.4](v0.0.4/SPEC.md): standard structure and examples at the root.
- [v0.0.5](v0.0.5/SPEC.md): installation from the registry in all flows.
- [v0.0.6](v0.0.6/SPEC.md): public presentation, license, and safe update.
- [v0.0.7](v0.0.7/SPEC.md): real projects and local artifact protection.
- [v0.0.8](v0.0.8/SPEC.md): preservation, transactions, and deeper validation.
- [v0.0.9](v0.0.9/SPEC.md): coexistence and documentation evolution without loss.
- [Two registries](dual-registry/SPEC.md): equal version and bytes on npm and
  GitHub.
- [v0.0.10](v0.0.10/SPEC.md): release with installation from both registries and
  prerequisites.
- [Security ecosystem](security-ecosystem/SPEC.md): local flows and scanners.
- [Development ecosystem](development-ecosystem/SPEC.md):
  specialists, collaboration, and proofs.
- [Pipeline reliability](ci-resilience/SPEC.md): tests and releases.
- [State folder](state-directory/SPEC.md): safe migration to `state`.
- [Safe sync](safe-synchronization/SPEC.md): preserve own resources.
- [Claude rule scope](claude-rule-scope/SPEC.md): avoid undue global activation
  and migrate pointers with preservation.
- [Integration without replacement][additive]: additions to existing files.
- [Compatibility with real projects][oss]: public projects and reproducible
  examples.
- [Project ignore](project-ignore/SPEC.md): preserve the root file.
- [Client ignore](client-ignore/SPEC.md): local default and project exceptions.
- [MCP sync per harness](mcp-harness-sync/SPEC.md): proposal of shared
  configuration and native per-client projections.
- [Tool and versions](tool-release/SPEC.md): safe update and release tags.
- [Automatic tags](automatic-release-tags/SPEC.md): publishing after CI passes.
- [Temporary destinations](target-paths/SPEC.md): correct paths and safe links.
- [Order before implementation](preimplementation-order/SPEC.md): product,
  spec, and configuration before code.
- [Discovery and preservation](discovery-preservation/SPEC.md): skill routes,
  safe sync, and validation in real projects.
- [Conservative recovery](conservative-recovery/SPEC.md): draft to preserve
  human content and guide recovery after failures.
- [Recovery records](recovery-records/SPEC.md): contract of the records and
  component proofs.
- [Disk journal](disk-journal/SPEC.md): exclusive publishing of records.
  The integration into the installer and sync is in the 0.0.31 changelog.
- [Recovery manifest](recovery-manifest/SPEC.md): checkable private backups of
  the snapshot given to the recovery mechanism.
- [Temporary file permissions](sync-permissions/SPEC.md): protection of the mode
  of existing files during sync.
- [Private backup](private-backup/SPEC.md): isolation of the installer's backup
  folder, with explicit limits per platform.
- [TOML preservation](toml-preservation/SPEC.md): historical draft with proofs of
  selective editing and removal in legacy installations.
- [Guided experience](guided-experience/SPEC.md): first use and next steps
  according to the project state.
- [Legacy documentation](legacy-documentation/SPEC.md): inventory, documentation
  by module, and evidence in code and tests.

Each increment links requirements, criteria, tests, and local evidence.
The [roadmap](../product/roadmap.md) distinguishes published releases from
pending work. The specs record the contract of their time, including the
historical defaults for client selection and Git exclusion. The guides for
[installation](../guides/installation.md) and [CLI](../guides/cli.md) document
the current behavior. [Spec tracking](../product/spec-audit.md) records the
criteria whose review and validation are pending.

These are the increments of AgentDevKit itself. To create a spec for your
project, follow the [flow](../guides/workflow.md) and use the
[shared templates](../../.pbai4devs/templates/README.md).

[Wiki](../README.md) · [Roadmap](../product/roadmap.md)

[additive]: additive-integration/SPEC.md
[oss]: real-projects/SPEC.md

[reading-en]: README.md
[reading-pt]: ../pt-BR/specs/README.md
[reading-es]: ../es/specs/README.md
