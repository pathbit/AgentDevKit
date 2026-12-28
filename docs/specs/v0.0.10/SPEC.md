---
description: Publishing of the installation documentation and of the distribution in both registries.
status: approved
version: 0.0.10
---

# Publish and check both installation paths

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Publish version 0.0.10 with the prerequisite and installation guides already
approved. Make the same bytes available on npm and GitHub Packages and prove
consumption of the published version at both destinations.

## Contract

- Keep public npm without login and GitHub Packages with its own authentication.
- Use only the CI-approved artifact of the tag commit.
- Check version, integrity, public visibility, and repository association.
- Include both installation commands in the README, guides, and release notes.
- Preserve previous versions, human files, and existing configurations.
- Keep downloads and evidence in ignored directories.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Version, lockfile, changelog, guides, and notes consistent with 0.0.10. |
| AC-002 | CI passed on the four profiles and tag on the checked commit. |
| AC-003 | Version 0.0.10 public in both registries, with bytes equal to CI. |
| AC-004 | Version, init, doctor, and sync --check pass in both registries. |
| AC-005 | License and guides included, without local artifacts or credentials. |

## Validation

Test notes generation and local distribution. After CI, publish the tag, download
the original artifact, and compare the checksums of the release and the
registries. Use new caches and projects: npm without credentials; GitHub with a
dedicated token. Check `latest`, public README, license, and the four CLI
commands.

The native system installers are documented with official sources; this release
does not claim to reinstall them on machines that already have the
prerequisites.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.10/SPEC.md
[reading-es]: ../../es/specs/v0.0.10/SPEC.md
