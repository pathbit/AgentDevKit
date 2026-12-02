---
description: Shared configuration and synchronization of MCP servers by harness.
status: rascunho
language: en
---

# MCP synchronization by harness

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

## Objective

Declare the project's MCP servers in `.pbai4devs/mcp/servers.json` and keep
native configuration for the selected harnesses in sync whenever the kit is
installed, updated, or synchronized. Projects with existing configuration
keep their own entries and each client's trust decisions.

## Functional requirements

- The project manifest has a schema version, stable IDs, HTTP and stdio
  transports, optional client selection, and references to environment
  variables. `update` preserves the project manifest. If the manifest is
  absent in an older installation, the project has no declared servers.
- The catalog starts empty. The team can edit the JSON directly or use
  `mcp list`, `mcp add`, `mcp set`, and `mcp remove`. Sync applies the
  declared servers to the selected clients.
- `init`, `update`, `sync`, changes to client selection through `agents`, and
  the direct sync script use the same MCP planning logic. `doctor`,
  `sync --check`, and dry runs show applicable destinations, pending items,
  and conflicts. The `none` selection generates no native configuration.
- An equivalent existing entry satisfies the declaration and remains
  project-owned. Removing a server or client withdraws only the kit's intact
  contribution. Entries with conflicting IDs and entries modified by the
  project are preserved, even with `--force`.

## Project destinations

| Client | File and structure |
| --- | --- |
| [Claude Code][claude] | Root `.mcp.json`, `mcpServers`. |
| [Codex][codex] | `.codex/config.toml`, `[mcp_servers.<id>]`. |
| [Cursor][cursor] | `.cursor/mcp.json`, `mcpServers`. |
| [Copilot CLI][copilot] | `.mcp.json` when present, otherwise `.github/mcp.json`, `mcpServers`. |
| [VS Code][vscode] | `.vscode/mcp.json`, `servers`, when Copilot is selected. |
| [OpenCode 2][opencode] | `opencode.json(c)` at the root or in `.opencode/`, `mcp.servers`. |
| [Antigravity][antigravity] | `.agents/mcp_config.json`, `mcpServers`. |
| [ZCode][zcode] | `.zcode/config.json`, `mcp.servers`. |
| [Kimi Code][kimi] | `.kimi-code/mcp.json`, `mcpServers`. |
| [MiniMax Code][minimax] | Root `.mcp.json`, `mcpServers`. |
| [MiMo Code][mimo] | `.mimocode/mimocode.json(c)`, `mcp`. |
| [DeepSeek Harness][deepseek] | Depends on the installed MCP plugin. The CLI reports the limitation when a native format has yet to be verified. |

Claude Code and MiniMax read the same file. The generated configuration
combines compatible contributions without duplicating IDs. Installed tools
may discover this file even if the kit did not select them. If a format or
transport has no verified equivalent, the kit reports a diagnostic for each
affected client and ID.

[OpenCode][opencode-config] loads both layers. Configuration in
`.opencode/` can override root configuration. Sync checks the effective
entry before reporting convergence and reports collisions between layers.
Copilot uses the tool filter declared for the server and preserves filters
on existing native entries. Project discovery of `.kimi-code/mcp.json`
is specific to Kimi Code.

## Preservation and security

- The workspace is the working directory or the path passed to `--target`,
  regardless of how the executable was installed. On apply, Claude Code's
  `mcp add-json --scope project` and OpenCode 2's project-scoped `mcp add`
  run in temporary directories with isolated profiles. The kit checks the
  native entry and publishes the merge to the selected workspace. Clients
  without a verified project command use their project file. Dry runs and
  checks only calculate the plan.

- Sync preserves harness user files, trust decisions, project-owned native
  entries, comments, permissions, and the Git index. Tracked files that would
  require a write are subject to the kit's existing protections. Equivalent
  entries remain valid as project-owned configuration.
- The kit writes credential references where the native format permits them.
  During planning, diagnostics, and synchronization, the kit never reads
  credential values to generate configuration, modifies the global
  environment, installs dependencies automatically, or starts servers.
- Planning and the existing protections handle invalid configuration,
  duplicate entries, paths outside the project, links, and concurrent changes.
  Diagnostics identify paths and IDs without exposing their contents.
- Local state records proof of ownership by destination and ID and omits
  configuration values. Generated configuration and state are part of the
  same recovery transaction. Removals require that proof.

## Proposed implementation plan

1. Add the schema, catalog, and adapters to `.pbai4devs`. Verify each client's
   formats and limitations, including JSONC variants and TOML tables. Include
   the resource in the distribution and the build and ignore rules.
2. Implement a shared MCP planner that makes targeted edits in JSON, JSONC,
   and TOML. Integrate validation and generation into installation and direct
   sync, with input revalidation in the existing transaction.
3. Add CLI commands and surface diagnostics. Verify selection and sync for
   Codex, Claude Code, and the other destinations.
4. Update the catalog, compatibility documentation, and [MCP guide][mcp-guide].
   Run the verification checks, obtain independent review, and
   run the final sync with `--check`.

## Acceptance criteria

Evidence is stored in `.agent-tests/mcp-harness-sync/<execucao>/`.

| ID | Check | Expected result | Evidence |
| --- | --- | --- | --- |
| AC-001 | Install in a new project and update a clone prepared with 0.0.45. | The project owns the manifest and the kit converges on the selected clients' destinations. | `cli-lifecycle.log` |
| AC-002 | Compare CLI and direct-sync results, then repeat with `--check`. | Both paths produce identical bytes and diagnostics. The second run has no pending writes. | `sync-parity.log` |
| AC-003 | Add and remove clients and servers with JSON, JSONC, and TOML fixtures. | Only contributions with proven ownership change. Project entries, comments, the index, and permissions are preserved. | `mcp-preservation.log` |
| AC-004 | Exercise invalid configuration and failures before and during application. | Conflicts, links, duplicates, and concurrent changes are reported. Recovery keeps state and files consistent. | `mcp-recovery.log` |
| AC-005 | Check the initial profile's manifest, generated configuration, and native discovery. | Codex and Claude Code read the project configuration. Other destinations and formats are validated against the matrix. | `mcp-harnesses.json` |
| AC-006 | Package through the official build and install from the tarball. | The package includes the schema, catalog, and code. Installation converges and private files stay out of the distribution. | `mcp-distribution.log` |

## Dependencies, documentation, and approval

This increment follows the [PRD](../../product/prd.md), the
[CLI UX](../../product/ux-ui.md), the [design](../../product/design.md),
the [roadmap](../../product/roadmap.md), and the contracts for
[sync](../safe-synchronization/SPEC.md),
[recovery](../recuperacao-conservadora/SPEC.md), and
[TOML preservation](../toml-preservacao/SPEC.md).
The [MCP guide][mcp-guide] documents registration and verification.
The user defined editable JSON, registration commands, and native projections
as the scope. Versioning and publication will be decided separately.

[antigravity]: https://antigravity.google/docs/mcp
[claude]: https://code.claude.com/docs/en/mcp
[codex]: https://learn.chatgpt.com/docs/config-file/config-basic
[copilot]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
[cursor]: https://cursor.com/docs/mcp
[deepseek]: https://github.com/deepseek-ai/deepseek-harness/discussions/13149
[kimi]: https://moonshotai.github.io/kimi-code/en/customization/mcp.html
[mimo]: https://github.com/XiaomiMiMo/MiMo-Code
[mcp-guide]: ../../kit/mcp/README.md
[minimax]: https://github.com/MiniMax-AI/minimax-code/blob/main/docs/examples.md
[opencode]: https://opencode.ai/docs/mcp-servers/
[opencode-config]: https://opencode.ai/docs/config/
[vscode]: https://code.visualstudio.com/docs/agents/reference/mcp-configuration
[zcode]: https://zcode.z.ai/en/docs/mcp-services
[reading-pt]: ../../../specs/mcp-harness-sync/SPEC.md
[reading-en]: SPEC.md
[reading-es]: ../../../es/specs/mcp-harness-sync/SPEC.md
