---
description: "AgentDevKit's Wiki, from first use to maintenance of the kit."
language: en
---

# AgentDevKit Documentation

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

AgentDevKit stores shared instructions in `.pbai4devs` and creates
references for the coding agents you select.

## See for objective

| Goal | Guide |
| --- | --- |
| Make your first request | [Quick start](../../README.en.md#quick-start) |
| Prepare the machine | [Prerequisites](guides/prerequisites.md) |
| Install with Node.js and npm | [Installation](guides/installation.md#install) |
| Review the generated files before Git | [What stays in the project][install] |
| Update the kit or change agents | [Update and choose agents][update] |
| Plan a product, run an application or review deliveries | [Workflow][flow] |
| Inventory or evolve existing documentation | [Inventory and update docs](guides/documentation.md) |
| Use an existing planning workflow | [Compare integrations](guides/comparacao.md) |
| Customize agent resources | [Resources][resources] · [Supported clients][clients] |
| See each resource type with an example | [Resource types](guides/resources.md#choose-the-right-type) |
| Delegate and review work | [Profiles and collaboration](guides/resources.md#experts-and-collaboration) |
| Register MCP servers | [MCP in the kit](../../.pbai4devs/mcp/README.md) (in Portuguese) |
| Find and check tools for a task | [Plugins and credits](guides/plugins.md) · [Tools and tests][tests] |
| Review local controls | [Local scanners and controls](guides/security.md) |
| Look up command options or JSON output | [CLI reference](guides/cli.md) |
| Recover from a problem | [Troubleshooting and recovery](guides/troubleshooting.md) |

## Understand the terms

| Term | Meaning |
| --- | --- |
| Skill | Procedure that guides decisions and actions of a task. |
| Rule | Guidance applicable to a working environment. |
| Command | Entry of a use case with steps, arguments and exit. |
| Agent profile | Responsible for a complete task. |
| Agent | Model running in the client; it reads and follows the instructions. |
| Client | AI application that reads the references, such as Claude Code, Codex or Copilot. |
| Adapter | Translates references to the format of each client. |
| Mirror | Note generated for a source resource. |
| Template | Model that will be filled with project decisions. |
| Spec | Scope of a delivery with verifiable criteria. |
| Evidence | Log of a check actually executed. |

The CLI installs, synchronizes and diagnoses files; the agent reads and executes
the instructions according to the capabilities of its client. A correct
reference does not prove that the client loaded or executed the skill.

## Product and maintenance

- [PRD](../product/prd.md): problem, public, requirements and limits.
- [Experience of CLI](../product/ux-ui.md): interaction, languages and outputs.
- [Technical design](../product/design.md): components, state and preservation of
  files.
- [Roadmap](../product/roadmap.md) e [specs](../specs/README.md): scope of deliveries.
- [Tasks](../tasks/README.md): work and evidence by increment.
- [Changelog](../../CHANGELOG.md): changes per version.
- [Contribute][contrib] · [Developer][development] · [Examples][examples].
- [Maintainer](../maintainers/README.md) ·
  [Releases](../maintainers/maintenance.md) ·
  [Publication](../maintainers/packages.md) ·
  [Community](../maintainers/community.md).

This wiki documents **AgentDevKit** and is not copied to the project that
receives the kit, which uses the
[templates](../../.pbai4devs/templates/README.md) for its own documents. The
README, this index and the guides are available in
[Brazilian Portuguese][reading-pt], [English][reading-en] and
[Spanish][reading-es]; the other documents are in Portuguese only. The language
saved in the CLI sets the tool messages and how agents communicate.

[Back to project](../../README.en.md)

[install]: guides/installation.md#whats-in-the-project
[update]: guides/installation.md#update-and-choose-agents
[flow]: guides/workflow.md
[clients]: ../../.pbai4devs/COMPATIBILIDADE.md
[tests]: guides/tools-and-testing.md
[contrib]: ../../CONTRIBUTING.md
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples
[resources]: guides/resources.md
[development]: ../maintainers/development.md

[reading-pt]: ../README.md
[reading-en]: README.md
[reading-es]: ../es/README.md
