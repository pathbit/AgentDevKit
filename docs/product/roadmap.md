---
description: Published deliveries, specs, and next steps of AgentDevKit.
status: current
---

# Roadmap

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

AgentDevKit shares resources among agents and installs them in new or existing
projects, preserving the team's files. The work follows product, experience,
design, architecture, roadmap, spec, implementation, and review.
The [PRD](prd.md), the [CLI UX](ux-ui.md), and the
[technical design](design.md) are recorded as approved; this does not replace the
tests of each delivery.

This roadmap organizes what has already been specified and what remains to be
checked. `[x]` identifies a **published release**; it does not mean that all the
spec criteria have been audited again. `[-]` indicates work in progress; `[ ]`,
pending work. Results depend on the evidence and the stated environment, not just
on a mark in this document.

## Published deliveries

Releases from `v0.0.1` to `v0.0.45` are on [GitHub][releases]. The
[changelog][changelog] details each version; the table groups the deliveries to
make reading easier. Versions record historical behavior and do not replace the
project's most recent decisions.

| State | Versions | Delivery | Related specs |
| --- | --- | --- | --- |
| [x] | 0.0.1–0.0.3 | Distribution, client selection, and shared sources. | [0.0.1][v1], [0.0.2][v2], [0.0.3][v3] |
| [x] | 0.0.4–0.0.6 | Project structure, examples, registries, license, and presentation. | [GitHub Packages][packages], [0.0.4][v4], [0.0.5][v5], [0.0.6][v6] |
| [x] | 0.0.7–0.0.10 | Existing projects, preservation, coexistence, and two registries. | [0.0.7][v7], [0.0.8][v8], [0.0.9][v9], [two registries][dual], [0.0.10][v10] |
| [x] | 0.0.11–0.0.13 | Local security, additive integration, and proofs in real projects. | [security][security], [integration][additive], [real projects][real] |
| [x] | 0.0.14–0.0.16 | Root ignore preservation, specialists, and portable CI. | [project ignore][project-ignore], [development][development], [CI][ci] |
| [x] | 0.0.17–0.0.21 | State migration, sync, historical local ignore, and tags. | [state][state], [sync][sync], [client ignore][client-ignore], [tool][tool], [tags][tags] |
| [x] | 0.0.22–0.0.23 | Discovery, preservation, destinations, and implementation order. | [discovery][discovery], [destinations][targets], [order][order] |
| [x] | 0.0.24–0.0.27 | Protection of human content, review, index, and limits of Git queries. | [discovery][discovery], [sync][sync] |
| [x] | 0.0.28–0.0.30 | Script preparation and execution, bootstrap, and project matrix. | [development][development], [discovery][discovery] |
| [x] | 0.0.31–0.0.33 | Recovery journal, criteria-based review, and adapter migration. | [recovery][recovery], [journal][journal], [Claude scope][claude-scope] |
| [x] | 0.0.34 | Guided journey and references to methods already present in the project. | [guided experience][guided] |
| [x] | 0.0.35 | Inventory and documentation journey for existing systems. | [legacy documentation][legacy-doc] |
| [x] | 0.0.36–0.0.38 | Client selection saved per project, removal of Gemini CLI, native ZCode subagents, and preview of metadata blocks on macOS. | [changelog][changelog] |
| [x] | 0.0.39–0.0.42 | Checkable list of agents, `init --local`, integration and publishing through `main`, npm 12, and macOS provenance. | [changelog][changelog] |
| [x] | 0.0.43–0.0.45 | Versioned selection in `project.json`, journals and backups in `.pbai4devs/.local/`, Copilot commands as skills, and per-worktree ignore diagnosis. | [changelog][changelog] |

The [initial spec][v1] organizes the first delivery; the others are in the
[spec index][specs]. An approved spec records scope; on its own it does not prove
that its criteria are still met in every version or client.
[Spec tracking](spec-audit.md) gathers the audit state of each one.

## Priorities and pending items

| Front | Next check |
| --- | --- |
| Preservation and recovery | Revalidate the criteria of the recovery specs with the Git, metadata, and concurrency proofs for each platform. [Spec tracking](spec-audit.md) |
| Clients, commands, and resources | Check changes in discovery, metadata, and compatibility in the affected client and test preservation when updating existing installations. [Compatibility](../../.pbai4devs/COMPATIBILITY.md) |
| MCP sync | Approve the proposal for a shared source and sync to the selected harnesses. [MCP spec](../specs/mcp-harness-sync/SPEC.md) |
| Documentation of existing systems | Check the link between inventory, code behavior, and proofs per flow. [Guide](../guides/documentation.md) |
| Pipeline and distribution | Run the proofs of the candidate commit and compare the approved artifact in both registries when there is a new version. [Maintenance](../maintainers/maintenance.md) |

## Dependencies for a next publication

1. Finish the adjustments and resolve the pending criteria of the affected specs.
2. Test the final state and record evidence, limitations, and independent review.
3. Pass the CI matrix and check the candidate artifact before publishing.
4. Define the next version and publish the release and packages tied to its tag;
   compare the published artifacts and test their installation from both
   registries.

No future version or date is assumed. Approval of a spec or the existence of a
tag does not replace the tests of the change in progress.

## Continuous evolution

The record of validations of earlier candidates left this file; see
`git log -p -- docs/product/roadmap.md`.

- [ ] Review the specs and criteria affected by the current Git policy, keeping
  the release history and without declaring old criteria approved by
  equivalence. Record decisions and dependencies before new increments.
- [ ] Evolve skills, profiles, and proofs for architecture, backend, frontend,
  QA, security, review, and performance according to proven needs. Use available
  subagents and adversarial review when the scope allows.
- [ ] Improve the flow of configuration, product, UX, design, architecture, and
  specs: gather questions at the start, respect dependencies, and validate
  criteria before implementing. Templates should support decisions without
  inventing product.
- [ ] Validate selection and sync of the supported clients in the available
  interfaces, including Copilot and Antigravity. Shared sources stay in the hub;
  the user's preexisting resources and configurations are preserved.
- [ ] Check detection and installation of Node.js when missing, according to the
  system, and installation, update, and diagnosis of the tools through
  reproducible commands. Guide real browser and desktop tests when applicable;
  version the test code and keep results and temporary projects out of Git.
- [ ] Keep installation, prerequisites, commands, troubleshooting, and
  publishing consistent with the actual behavior. [Issues][issues] and
  [contributions][contributing] may propose improvements; each delivery requires
  its own scope and validation.
- [-] Keep checking CI on Linux, macOS, and Windows and the flow of tag, release,
  and publishing to both registries with the same approved artifact.
  The local build preserves a diverging previous output, and the check prepares a
  separate copy. The release suites passed on macOS and Linux; `full` was
  simulated. Windows, real Actions, and publishing of the current state are
  pending.

### Open items from the previous record

Statements of the items that were pending or in progress in the record of earlier
candidates, in the original order. The limits and evidence of each one are in the
Git history mentioned above; use the priority fronts and the evidence of the
corresponding version to decide what still needs to be checked.

Preservation and reliability:

- [-] Validate and deliver the local fix for the divergence between the CLI sync
  and the direct synchronizer.
- [-] Check the integration of the
  [recovery records](../specs/recovery-records/SPEC.md), of the
  [disk journal](../specs/disk-journal/SPEC.md), and of the
  [backup and manifest](../specs/recovery-manifest/SPEC.md) in the installer and
  in sync.
- [-] Fix the creation of temporary files so it does not widen the mode of
  existing files; the [spec](../specs/sync-permissions/SPEC.md) records proofs
  and limits.
- [-] Finish and review the local changes to `init`, `update`, `sync`,
  diagnosis, and audit.
- [-] Validate the
  [conservative recovery](../specs/conservative-recovery/SPEC.md)
  implemented in the installer and in sync.
- [-] Ensure protection and diagnosis of backups that may contain private data.
- [-] Check the preservation of native metadata of existing files on the
  supported platforms.
- [-] Diagnose diverging derived records without replacing human TOML.
- [-] Apply the current decision: new operations must not change the Git
  configuration, edit `.git/info/exclude`, or create or change ignores at the
  root or in the clients.
- [-] Validate the Copilot rule adjustments and the preservation of human rules
  and metadata.
- [-] Fix the [Claude rule scope](../specs/claude-rule-scope/SPEC.md) and migrate
  pointers without widening activation or deleting human content.
- [-] Validate the implementation skill in real clients.
- [-] Prove skill creation and use in separate sessions.
- [-] Check sharing between clients.
- [-] When creating an agent with native YAML, use the CLI `sync` to recompose
  the manifest and check the generated frontmatter.
- [ ] Review conflicts and outdated pointers in the sync of the development
  checkout, without deleting existing content or Git exclusions.
  The situation depends on the local files and configurations of each
  environment.
- [ ] Run the full suite of the final state, including the installed package, and
  follow the real matrix on Linux, Windows, and macOS. NTFS cases, skips,
  volumes without hardlinks, and concurrency limits must have an explicit result.
- [-] Check backups, pending operation, and review of the partial state in the
  conservative recovery candidate.
- [ ] Update the documentation and record evidence and independent review of the
  final diff before creating a commit, tag, or publishing a new version.

Proofs in projects and clients:

- [-] Expand the tests in empty and existing projects, including your own agent
  files, staged files, collisions, client selection, and repeated operations.
- [ ] Repeat the proofs in real public projects, with pinned revisions and the
  candidate package. The `test:oss` command is separate from `npm test`; record
  projects, versions, results, and blockers without including clones or reports
  in Git.
- [ ] Check the catalog inventory against the real sources before measuring
  coverage; rebuild indexes in test copies, preserving the checkout.
- [ ] Keep a matrix per project, client, and applicable skill or profile, with
  version, loaded resource, result, and evidence. Distinguish structure,
  discovery, and real execution; record blockers and non-applicable cases.
  Selection combinations do not replace execution proofs in each client.
- [ ] Keep the evidence of the `0.0.21` installation in a target project separate
  from future kit changes; before applying again, check once more the project's
  existing files, index, and `.gitignore`. Locate the report of that
  installation and make it available for reference without exposing private data.

[Wiki](../README.md) · [Product](README.md) · [Specs][specs] ·
[Release process](../maintainers/maintenance.md)

[releases]: https://github.com/pathbit/AgentDevKit/releases
[issues]: https://github.com/pathbit/AgentDevKit/issues
[contributing]: ../../CONTRIBUTING.md
[changelog]: ../../CHANGELOG.md
[specs]: ../specs/README.md
[v1]: ../specs/v0.0.1/SPEC.md
[v2]: ../specs/v0.0.2/SPEC.md
[v3]: ../specs/v0.0.3/SPEC.md
[packages]: ../specs/github-packages/SPEC.md
[v4]: ../specs/v0.0.4/SPEC.md
[v5]: ../specs/v0.0.5/SPEC.md
[v6]: ../specs/v0.0.6/SPEC.md
[v7]: ../specs/v0.0.7/SPEC.md
[v8]: ../specs/v0.0.8/SPEC.md
[v9]: ../specs/v0.0.9/SPEC.md
[dual]: ../specs/dual-registry/SPEC.md
[v10]: ../specs/v0.0.10/SPEC.md
[security]: ../specs/security-ecosystem/SPEC.md
[additive]: ../specs/additive-integration/SPEC.md
[real]: ../specs/real-projects/SPEC.md
[project-ignore]: ../specs/project-ignore/SPEC.md
[development]: ../specs/development-ecosystem/SPEC.md
[ci]: ../specs/ci-resilience/SPEC.md
[state]: ../specs/state-directory/SPEC.md
[sync]: ../specs/safe-synchronization/SPEC.md
[client-ignore]: ../specs/client-ignore/SPEC.md
[tool]: ../specs/tool-release/SPEC.md
[tags]: ../specs/automatic-release-tags/SPEC.md
[discovery]: ../specs/discovery-preservation/SPEC.md
[targets]: ../specs/target-paths/SPEC.md
[order]: ../specs/preimplementation-order/SPEC.md

[recovery]: ../specs/conservative-recovery/SPEC.md
[journal]: ../specs/disk-journal/SPEC.md
[claude-scope]: ../specs/claude-rule-scope/SPEC.md
[guided]: ../specs/guided-experience/SPEC.md
[legacy-doc]: ../specs/legacy-documentation/SPEC.md

[reading-en]: roadmap.md
[reading-pt]: ../pt-BR/product/roadmap.md
[reading-es]: ../es/product/roadmap.md
