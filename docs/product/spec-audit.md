---
description: Tracking of the review of the specs and their evidence.
status: in progress
---

# Spec tracking

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

This index records the work needed to know the state of each criterion.
**Pending** means that the individual audit has not been completed yet; it does
not mean that the feature is missing. Releases, old tests, and approved specs
help locate evidence, but do not replace this check.

For each spec, review its criteria, associate tests and evidence with the version
and the environment, record pending items or blockers, and distinguish later
decisions that replaced historical criteria. Private files and local results stay
out of Git; record a safe reference or explain the blocker.

| Spec | Topic | Criteria audit |
| --- | --- | --- |
| [v0.0.1](../specs/v0.0.1/SPEC.md) | Distribution | Pending |
| [v0.0.2](../specs/v0.0.2/SPEC.md) | Agent selection | Pending |
| [v0.0.3](../specs/v0.0.3/SPEC.md) | Sources and local generation | Pending; review Git policy |
| [GitHub Packages](../specs/github-packages/SPEC.md) | Package on GitHub | Pending |
| [v0.0.4](../specs/v0.0.4/SPEC.md) | Structure and examples | Pending |
| [v0.0.5](../specs/v0.0.5/SPEC.md) | Installation from the registry | Pending |
| [v0.0.6](../specs/v0.0.6/SPEC.md) | Presentation and license | Pending |
| [v0.0.7](../specs/v0.0.7/SPEC.md) | Existing projects | Pending; review Git policy |
| [v0.0.8](../specs/v0.0.8/SPEC.md) | Preservation and validation | Pending; review Git policy and reconcile rollback and concurrency |
| [v0.0.9](../specs/v0.0.9/SPEC.md) | Existing agents and documents | Pending |
| [Two registries](../specs/dual-registry/SPEC.md) | Synchronized publishing | Pending |
| [v0.0.10](../specs/v0.0.10/SPEC.md) | Installation from both registries | Pending |
| [Security](../specs/security-ecosystem/SPEC.md) | Local security ecosystem | Pending |
| [Additive integration](../specs/additive-integration/SPEC.md) | Integration without replacement | Pending; review Git policy |
| [Real projects](../specs/real-projects/SPEC.md) | Real projects and examples | Pending; review Git policy |
| [Project ignore](../specs/project-ignore/SPEC.md) | Root ignore | Pending; review Git policy |
| [Development](../specs/development-ecosystem/SPEC.md) | Development ecosystem | Pending |
| [CI](../specs/ci-resilience/SPEC.md) | Pipeline reliability | Pending |
| [State](../specs/state-directory/SPEC.md) | State folder | Pending; review Git policy |
| [Sync](../specs/safe-synchronization/SPEC.md) | Safe sync | Pending |
| [Client ignore](../specs/client-ignore/SPEC.md) | Local ignores | Pending; review Git policy |
| [Tool](../specs/tool-release/SPEC.md) | Tool and versions | Pending |
| [Tags](../specs/automatic-release-tags/SPEC.md) | Automatic tags | Pending |
| [Discovery](../specs/discovery-preservation/SPEC.md) | Discovery and preservation | Pending |
| [Destinations](../specs/target-paths/SPEC.md) | Installation destinations | Pending |
| [Order](../specs/preimplementation-order/SPEC.md) | Order before implementation | Pending |
| [Conservative recovery](../specs/conservative-recovery/SPEC.md) | Recovery after failure | Draft; decisions and proofs pending |
| [Recovery records](../specs/recovery-records/SPEC.md) | Records and transitions | Criterion-by-criterion review pending |
| [Disk journal](../specs/disk-journal/SPEC.md) | Persistence and publishing of records | Criterion-by-criterion review pending |
| [Recovery manifest](../specs/recovery-manifest/SPEC.md) | Snapshot integrity | Criterion-by-criterion review pending |
| [Private backup](../specs/private-backup/SPEC.md) | Protection of local backups | Criterion-by-criterion review pending |
| [Temporary file permissions](../specs/sync-permissions/SPEC.md) | File metadata | Criterion-by-criterion review pending |
| [Claude rule scope](../specs/claude-rule-scope/SPEC.md) | Discovery and legacy rules | Criterion-by-criterion review pending |
| [TOML preservation](../specs/toml-preservation/SPEC.md) | Legacy commands | Criterion-by-criterion review pending |
| [Guided experience](../specs/guided-experience/SPEC.md) | First steps | Published in 0.0.34; criterion-by-criterion review pending |
| [Legacy documentation](../specs/legacy-documentation/SPEC.md) | Inventory and evidence | Published in 0.0.35; criterion-by-criterion review pending |

When you finish an audit, add a traceable reference per criterion, with state and
evidence, and update the corresponding row. See the [roadmap](roadmap.md) for
priorities and dependencies.

[reading-en]: spec-audit.md
[reading-pt]: ../pt-BR/product/spec-audit.md
[reading-es]: ../es/product/spec-audit.md
