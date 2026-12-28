---
description: Safe creation and publishing of tags for checked versions.
---

# Automatic release tags

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Acceptance criteria

- AC-001: CI creates `v<version>` on the main branch commit only after the whole
  matrix passes and starts publishing the same commit.
- AC-002: Changes without a new version do not duplicate publications; existing
  tags are never moved, and collisions or version regressions prevent publishing.
- AC-003: The release and the two packages use the same artifact and the same
  version as the tag; publishing requires the full CI to have passed.
- AC-004: Tests check undue events, failures, collisions, resumption, and races
  without creating tags or publishing real packages.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/automatic-release-tags/SPEC.md
[reading-es]: ../../es/specs/automatic-release-tags/SPEC.md
