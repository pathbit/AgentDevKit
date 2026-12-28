---
description: Same public version on npm and GitHub Packages and cleanup of the failed history.
status: approved
---

# Synchronized publishing

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Remove the old runs with errors, preserving passing runs and published releases.
Publish the same AgentDevKit to npm and GitHub Packages, without changing the
number or the content of an already published version.

## Contract

- Delete only finished runs with a confirmed failure.
- Preserve tags, releases, assets, and passing runs.
- Use the original CI-approved TGZ in both registries.
- Keep `npx` from public npm without authentication as the default option.
- Authenticate GitHub with its own token, without sharing credentials.
- Confirm public visibility, version, and integrity at both destinations.
- Publish both on the next tags; allow completing only one destination.
- Refuse an existing version with different bytes; never repackage the tag.

## Acceptance criteria

| ID | Proof |
| --- | --- |
| AC-001 | Failed runs removed; passing ones and releases preserved. |
| AC-002 | Same version and same checksum in both registries. |
| AC-003 | GitHub public and associated with the correct repository. |
| AC-004 | Tokens isolated and anonymous access to npm preserved. |
| AC-005 | Automation publishes both and allows resuming one destination. |
| AC-006 | Tests and review passed; consumption from both destinations checked. |

## Validation

Compare remote inventories before/after the cleanup. Test registry profiles,
authentication errors, diverging integrity, repetition, and workflow selection.
Complete version `0.0.9` on GitHub with its original artifact, compare the
registries, and prove installation, diagnosis, and sync.

Proofs are kept in `tmp/` or `.agent-tests/`, ignored by Git.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/dual-registry/SPEC.md
[reading-es]: ../../es/specs/dual-registry/SPEC.md
