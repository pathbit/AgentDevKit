---
description: Publishing of the single package to the GitHub npm registry.
status: approved
---

# npm package on GitHub Packages

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Publish `@pathbit/agentdevkit` to GitHub Packages, linked to this repository, for
installation with `npx`. Scope confirmed by the user in this request.
The [PRD](../../product/prd.md), the [design](../../product/design.md), and the
[CLI UX](../../product/ux-ui.md) already define the product. This increment is a
new distribution channel for the existing package, with no change to the CLI
interface.

## Contract

- One npm package with CLI, skills, and shared resources.
- Publish the CI-approved tarball, preserving source, version, and bytes.
- Use the Actions `GITHUB_TOKEN` with package write permission.
- Include publishing in future releases and allow adding an existing tag to the
  registry without recreating its release.
- Check the integrity of the version in the registry; versions with other bytes
  are conflicts. A repetition with equal bytes is safe.
- Prove CLI installation from the registry, with the workflow credential.
- Document that GitHub Packages requires authentication even for public npm
  packages; do not version credentials or change the user's local login.

Do not split components into multiple packages, do not create an npmjs registry
entry, and do not modify published tags. Dependency:
[v0.0.3](../v0.0.3/SPEC.md).

## Acceptance criteria

| ID | Result | Proof |
| --- | --- | --- |
| AC-001 | Single package with registry and repository defined. | Metadata. |
| AC-002 | Publishes the approved artifact, without repack. | Tests and workflow. |
| AC-003 | Repetition and conflicts handled by integrity. | Negative tests. |
| AC-004 | CLI installed from the registry runs correctly. | Real Actions. |
| AC-005 | Login, npx, limits, and maintenance documented. | Lint and review. |

Evidence in `.agent-tests/github-packages/`, outside Git. Publishing version
0.0.3 uses the artifact of its existing tag; future versions follow CI.

[Specs](../README.md) · [Roadmap](../../product/roadmap.md)

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/github-packages/SPEC.md
[reading-es]: ../../es/specs/github-packages/SPEC.md
