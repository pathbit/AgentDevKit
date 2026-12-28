---
description: Safe update of agent-browser and recovery by version.
---

# Tool and version update

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

agent-browser started distributing executables in optional per-platform packages.
The update must work without losing existing installations.

## Acceptance criteria

- AC-001: The installer accepts the previous and current layouts of
  agent-browser, validates executables suited to the platform, and proves the
  installed version.
- AC-002: Invalid or incomplete paths are refused before the swap; failures
  preserve the previous installation and do not cross unsafe links.
- AC-003: Each release and package of the flow points to the tag of the same
  version; the documentation explains how to look up a version and simulate its
  use.
- AC-004: Automated tests cover layouts and failures, and CI checks Linux,
  Windows, and macOS in the configured matrix before publishing.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/tool-release/SPEC.md
[reading-es]: ../../es/specs/tool-release/SPEC.md
