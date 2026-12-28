---
description: Shared source and sync of MCP servers per harness.
status: draft
---

# MCP sync per harness

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Goal

Declare the project's MCP servers in `.pbai4devs/mcp/servers.json` and keep the
native configurations of the selected harnesses on each installation, update, or
sync. A project with existing configuration keeps its own entries and each
client's trust decisions.

## Functional requirements

- The project manifest has a schema version, stable IDs, HTTP and stdio
  transports, optional per-client selection, and references to environment
  variables. `update` preserves the project manifest. A missing manifest in old
  installations equals zero declared servers.
- The catalog starts empty. The team can edit the JSON directly or use
  `mcp list`, `mcp add`, `mcp set`, and `mcp remove`. Sync applies the declared
  servers to the selected clients.
- `init`, `update`, `sync`, selection change through `agents`, and the direct
  synchronizer use the same MCP planning. `doctor`, `sync --check`, and the
  simulations show the applicable destinations, pending items, and conflicts.
  The `none` selection generates no native configuration.
- A preexisting equivalent entry satisfies the configuration without being
  adopted. Removing a server or client removes only the kit's intact
  contribution. Colliding IDs and entries changed by the project are preserved,
  including with `--force`.

## Project destinations

| Client | File and structure |
| --- | --- |
| [Claude Code][claude] | `.mcp.json` at the root, `mcpServers`. |
| [Codex][codex] | `.codex/config.toml`, `[mcp_servers.<id>]`. |
| [Cursor][cursor] | `.cursor/mcp.json`, `mcpServers`. |
| [Copilot CLI][copilot] | `.mcp.json` when present, otherwise `.github/mcp.json`, `mcpServers`. |
| [VS Code][vscode] | `.vscode/mcp.json`, `servers`, on the Copilot selection. |
| [OpenCode 2][opencode] | `opencode.json(c)` at the root or in `.opencode/`, `mcp.servers`. |
| [Antigravity][antigravity] | `.agents/mcp_config.json`, `mcpServers`. |
| [ZCode][zcode] | `.zcode/config.json`, `mcp.servers`. |
| [Kimi Code][kimi] | `.kimi-code/mcp.json`, `mcpServers`. |
| [MiniMax Code][minimax] | `.mcp.json` at the root, `mcpServers`. |
| [MiMo Code][mimo] | `.mimocode/mimocode.json(c)`, `mcp`. |
| [DeepSeek Harness][deepseek] | Depends on the installed MCP plugin. The CLI reports the limitation when there is no proven native format. |

Claude Code and MiniMax read the same file. The projection gathers compatible
contributions without duplicating IDs; installed tools may discover that file
even when the kit did not select them. A format or transport without proven
equivalence generates a diagnosis per client and per ID.

[OpenCode][opencode-config] loads both layers. The configuration in `.opencode/`
may override the root one. Sync checks the effective entry before declaring
convergence and reports collisions between the layers.
Copilot uses the tool filter declared for the server and preserves the filter of
existing native entries. Project discovery of `.kimi-code/mcp.json` is specific
to Kimi Code.

## Preservation and security

- The root is the execution directory or the one set in `--target`, whatever the
  source of the executable. On application, the Claude Code CLI uses
  `mcp add-json --scope project` and the OpenCode 2 CLI uses `mcp add` in
  temporary directories with isolated profiles. The kit checks the native entry
  and publishes the merge to the chosen root. Destinations without a proven
  project command use the project file. Simulation and check only compute the
  plan.

- Sync preserves personal harness files, trust choices, own native entries,
  comments, permissions, and the Git index. A tracked file that would require
  writing follows the kit's current protection. Equivalent entries are still
  accepted as own configuration.
- The kit writes references to credentials where the native format allows it.
  The kit never reads credential values to project the configuration, changes the
  global environment, installs dependencies automatically, or starts servers
  during planning, diagnosis, and sync.
- Invalid configuration, duplicates, paths outside the project, links, and
  concurrent changes are handled by planning and by the existing protections.
  Diagnostics identify paths and IDs without exposing contents.
- The local state records proof of ownership per destination and ID, without
  writing configuration values. Projections and state are part of the same
  recovery transaction. Any removal depends on this proof.

## Proposed implementation plan

1. Register schema, catalog, and adapters in `.pbai4devs`. Confirm the formats
   and limits of each client, including JSONC variants and TOML tables. Include
   the resource in the distribution and in the build and ignore rules.
2. Implement a shared MCP planner with localized editing in JSON, JSONC, and
   TOML. Integrate validation and projections into installation and direct sync,
   along with revalidation of the entries in the existing transaction.
3. Integrate the commands and results into the CLI. Validate selection and sync
   for Codex and Claude Code, besides the other destinations.
4. Update the catalog, compatibility, and the [MCP guide][mcp-guide]. Run the
   proofs, the independent review, and the final sync with `--check`.

## Acceptance criteria

The proofs are kept in `.agent-tests/mcp-harness-sync/<run>/`.

| ID | Proof | Expected result | Evidence |
| --- | --- | --- | --- |
| AC-001 | Install in a new project and update a clone prepared with 0.0.45. | The manifest belongs to the project and the kit converges on the destinations of the chosen clients. | `cli-lifecycle.log` |
| AC-002 | Compare the CLI and direct synchronizer paths and repeat with `--check`. | Same bytes and diagnostics. The second run has no pending writes. | `sync-parity.log` |
| AC-003 | Add and remove clients and servers with JSON, JSONC, and TOML fixtures. | Only proven contributions change. Human entries, comments, index, and permissions stay preserved. | `mcp-preservation.log` |
| AC-004 | Exercise invalid configuration and failures before and during application. | Collisions, links, duplicates, and concurrent changes get a diagnosis; recovery keeps state and files consistent. | `mcp-recovery.log` |
| AC-005 | Check the manifest, the projections, and the native discovery of the initial profile. | Codex and Claude Code read the project configuration. The other destinations and formats are validated according to the matrix. | `mcp-harnesses.json` |
| AC-006 | Package with the official build and install from the tarball. | The package includes the schema, catalog, and code; installation converges and keeps private files out of the distribution. | `mcp-distribution.log` |

## Dependencies, documentation, and approval

The increment reuses the [PRD](../../product/prd.md), the
[CLI UX](../../product/ux-ui.md), the [design](../../product/design.md), the
[roadmap](../../product/roadmap.md), the contracts of
[sync](../safe-synchronization/SPEC.md),
[recovery](../conservative-recovery/SPEC.md), and
[TOML preservation](../toml-preservation/SPEC.md).
The [MCP guide][mcp-guide] documents registration and check.
The user defined editable JSON, registration commands, and native projections as
scope. Version and publishing are later decisions.

[antigravity]: https://antigravity.google/docs/mcp
[claude]: https://code.claude.com/docs/en/mcp
[codex]: https://learn.chatgpt.com/docs/config-file/config-basic
[copilot]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
[cursor]: https://cursor.com/docs/mcp
[deepseek]: https://github.com/deepseek-ai/deepseek-harness/discussions/13149
[kimi]: https://moonshotai.github.io/kimi-code/en/customization/mcp.html
[mimo]: https://github.com/XiaomiMiMo/MiMo-Code
[mcp-guide]: ../../../.pbai4devs/mcp/README.md
[minimax]: https://github.com/MiniMax-AI/minimax-code/blob/main/docs/examples.md
[opencode]: https://opencode.ai/docs/mcp-servers/
[opencode-config]: https://opencode.ai/docs/config/
[vscode]: https://code.visualstudio.com/docs/agents/reference/mcp-configuration
[zcode]: https://zcode.z.ai/en/docs/mcp-services

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/mcp-harness-sync/SPEC.md
[reading-es]: ../../es/specs/mcp-harness-sync/SPEC.md
