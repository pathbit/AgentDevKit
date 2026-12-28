---
description: Named package as the way to install and update.
status: approved
version: 0.0.5
---

# Installation from the registry

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Install the package published to public npm by name and version, without login.
The user chose this channel to install with `npx`, without downloading the
release.

Dependencies: [publishing to GitHub Packages](../github-packages/SPEC.md),
[standard structure](../v0.0.4/SPEC.md), [PRD](../../product/prd.md), and
[design](../../product/design.md). Change requested and execution authorized.

## Contract

- CLI, notes, and guides use `npx` with the package name, version, and registry.
- Do not require login to install and link the public package page.
- Keep the TGZ as the approved technical artifact, with checksum and provenance.
- After publishing, install from the registry in a temporary project and test
  version, `init`, `doctor`, and `sync --check` with a new cache, without
  credentials.
- Prioritize the `NPMJS_TOKEN` secret, mapped to `NPM_TOKEN` at publishing; use
  OIDC when it is missing. Authentication is only for the maintainer.
- Keep credentials out of Git and preserve human files and previous versions.

## Acceptance criteria

| ID | Result | Proof |
| --- | --- | --- |
| AC-001 | CLI suggests the named package on all systems. | Tests and output. |
| AC-002 | Notes and guides use the registry and point to the package. | Lint and review. |
| AC-003 | Publishing validates the consumer and refuses failures. | Negative tests. |
| AC-004 | Package installs from public npm without login. | Real Actions. |
| AC-005 | Previous versions and data are preserved. | Distribution and Git. |

Evidence in `.agent-tests/registry-installation/`. The CLI and the files are the
scope; there is no web or desktop interface to validate in this change.

[Specs](../README.md) · [npm package](../../maintainers/packages.md)

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.5/SPEC.md
[reading-es]: ../../es/specs/v0.0.5/SPEC.md
