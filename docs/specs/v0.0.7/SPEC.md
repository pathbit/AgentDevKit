---
description: Tests in real projects and protection of local artifacts.
status: approved
version: 0.0.7
---

# Compatibility with existing projects

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal and authorization

Meet the request to test the published package on open source projects with real
content, using clones in the ignored `tmp/`. Fix the lack of artifact protection
revealed in projects that did not have the AgentDevKit rules.

The work uses the [PRD](../../product/prd.md), the
[design](../../product/design.md), and the
[public distribution](../v0.0.6/SPEC.md). It does not change the cloned
applications.

## Contract

- Clone pinned commits of Express, Zod, and Chi; preserve the original projects.
- Compare bytes, types, permissions, links, HEAD, and staged changes.
- Check installation, update, repetition, own skill, and conflicts.
- Protect artifacts in the local ignore without rewriting the user's
  `.gitignore` or removing human files from the index. Respect sibling projects
  and exceptions.
- Keep the refusals of symbolic links. A safe block does not prove a successful
  installation; report it and check that there are no changes.
- Version the test; keep clones, logs, and results only in `tmp/`.
- Publish fixes as a new stable version; repeat the public proof.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Real matrix records result and preservation per project. |
| AC-002 | Artifacts are ignored without changing sources or sibling projects. |
| AC-003 | Regressions and independent review approve the fix. |
| AC-004 | Published stable package repeats the results and updates the router. |

## Check

- **AC-001:** run the runner against npm, including a staged case and blocks;
  record commits, version, and hashes. Do not confuse it with application tests.
- **AC-002:** test Git, installation without Git, nested project, mixed case,
  human exceptions, and already tracked artifacts. Do not force overwrites.
- **AC-003:** run package, infrastructure, lint, and distribution tests.
  Compare Express native tests before and after, without modifying its sources.
- **AC-004:** check release, `latest`, checksum, and anonymous installation;
  repeat the matrix with the published package and update the router with backup
  and diagnosis.

Evidence from the clones is kept in `tmp/oss-compatibility/`; the review report
in `.agent-tests/oss-compatibility/` references copies of these proofs.
Zod and Chi will have no native tests without the required runtimes/managers.
Do not conclude universal compatibility from this matrix.

## Affected documentation

Update installation, tests, changelog, indexes, and roadmap. Document the
protection of local artifacts and the limits of preexisting configurations.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.7/SPEC.md
[reading-es]: ../../es/specs/v0.0.7/SPEC.md
