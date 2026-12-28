---
description: Public presentation, license, and checked update of the kit.
status: approved
version: 0.0.6
---

# Public presentation and license

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal and authorization

Publish a stable version of AgentDevKit with clear identification on npm, a
readable README, and the license included in the installed hub. After
publishing, update `talquee-ai-router` preserving its files and data.

Scope authorized by the user's request. Approval allows doing the work; tests,
publishing, and update require their own proofs.
Dependencies: [PRD](../../product/prd.md), [design](../../product/design.md), and
[installation from the registry](../v0.0.5/SPEC.md).

## Contract

- Declare PathBit as author, relevant keywords, and MIT license in the package.
- Derive the published README from the source without changing the versioned
  file: remove YAML and convert local links into absolute GitHub URLs.
- Use the `LICENSE` at the package root as the source of `.pbai4devs/LICENSE`.
  Preserve the consumer's root license and protect conflicts in the hub.
- Keep Node 18+ in the launcher and Node 24+ in the core; isolate credentials and
  cache in the public consumption proofs, without installing tools implicitly.
- Confirm `latest`, integrity, and download before the anonymous proofs.
- Simulate the router update, check ownership, and preserve existing data,
  configurations, local tools, and human commits.

Do not create product documents in the router, redefine its license, or change
published versions. The delivery does not promise the total absence of bugs.

## Acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-001 | Package identifies PathBit, keywords, and MIT license. |
| AC-002 | The TGZ README has no YAML; local links become absolute. |
| AC-003 | Hub receives the canonical license without changing the consumer's. |
| AC-004 | Runtime and public consumption keep the environment contracts. |
| AC-005 | Stable version at `latest` installs and works without authentication. |
| AC-006 | Updated router preserves previous files, data, and commits. |

## Check plan

Results are kept in `.agent-tests/public-package/`, separate from this spec.
The test code is versioned. Each proof records command, version, prerequisites,
assertion, and evidence path in the review report.

- **AC-001:** inspect the `package.json` of the exact TGZ and the npm metadata;
  compare authorship, keywords, MIT, and version with the approved source.
- **AC-002:** test packaging and extract the TGZ; check the first line, file and
  image links, and preservation of the source README bytes.
- **AC-003:** run installation and distribution tests in new and existing
  projects; compare the licenses, test conflict, backup, and diagnosis.
- **AC-004:** run launcher, publishing, and distribution tests; prove runtime
  compatibility, isolated cache, and absence of tokens in the consumer.
- **AC-005:** publish the approved artifact; query `latest` and download; run
  `--version`, `init`, `doctor`, and `sync --check` in a new destination and
  cache.
- **AC-006:** save hashes and Git state of the router, review `--dry-run`, apply
  the pinned version, and repeat diagnosis/sync; compare own files, eight tool
  receipts, and history with the previous state.

The independent review checks the report and the findings before completion.
This change requires terminal and npm registry; it does not change a web/desktop
interface.

## Affected documentation

Update public README, installation/publishing guides, PRD, design, roadmap, spec
index, changelog, and license description in the hub. Review only the excerpts of
the router README affected by the update, preserving its context.

[Specs](../README.md) · [npm package](../../maintainers/packages.md)

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/v0.0.6/SPEC.md
[reading-es]: ../../es/specs/v0.0.6/SPEC.md
