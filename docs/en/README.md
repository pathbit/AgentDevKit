---
description: "AgentDevKit wiki, from first use to kit maintenance."
language: en
---

# AgentDevKit documentation

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

AgentDevKit keeps instructions for coding agents in `.pbai4devs` and
generates pointers for the chosen clients.

## Look up by goal

| Goal | Path |
| --- | --- |
| Make the first request | [Quick start](../../README.en.md#quick-start) |
| Prepare the machine | [Prerequisites](guides/prerequisites.md) |
| Install with Node.js and npm | [Installation](guides/installation.md#install) |
| Check the generated files before Git | [What stays in the project][install] |
| Update the kit or change clients | [Update and choose agents][update] |
| Plan a product, run an application or review deliveries | [Workflow][flow] |
| Survey or evolve the existing documentation | [Inventory and add to it](guides/documentation.md) |
| I already use another planning or context workflow | [Compare features](guides/comparacao.md) |
| Customize agents | [Resources][resources] → [compatibility][clients] |
| Understand each piece with an example | [Resource types](guides/resources.md#choose-the-right-type) |
| Choose specialists and distribute work | [Profiles and collaboration](guides/resources.md#specialists-and-collaboration) |
| Register MCP servers | [MCP in the kit](../../.pbai4devs/mcp/README.md) (in Portuguese) |
| Choose and check tools for a task | [Plugins and credits](guides/plugins.md) · [Tools and tests][tests] |
| Review security | [Local scanners and controls](guides/security.md) |
| Look up commands and JSON responses | [CLI reference](guides/cli.md) |
| Fix a problem | [Solutions and recovery](guides/troubleshooting.md) |

## Understand the terms

| Term | Meaning |
| --- | --- |
| Skill | Procedure that guides the decisions and actions of a task. |
| Rule | Guidance that applies to a work context. |
| Command | Entry point of a use case, with steps, arguments and output. |
| Agent profile | The one responsible for a complete task. |
| Agent | Model running in the client; it reads and follows the instructions. |
| Client | AI application that reads the pointers, such as Claude Code, Codex or Copilot. |
| Adapter | Translates references into each client's format. |
| Mirror | Pointer generated for a resource in the source. |
| Template | Base document to be filled in with the project's decisions. |
| Spec | Scope of a delivery, with verifiable criteria. |
| Evidence | Record of a check that was actually run. |

The CLI installs, synchronizes and diagnoses files; the agent reads and carries
out the instructions according to the capabilities of its client. A correct
pointer does not prove that the client loaded or ran the skill.

## Product and maintenance

- [PRD](../product/prd.md): problem, audience, requirements and limits.
- [CLI experience](../product/ux-ui.md): interaction, languages and output.
- [Technical design](../product/design.md): components, state and file
  preservation.
- [Roadmap](../product/roadmap.md) and [specs](../specs/README.md): scope of the
  deliveries.
- [Tasks](../tasks/README.md): work and evidence per increment.
- [Changelog](../../CHANGELOG.md): changes per version.
- [Contributing][contrib] · [Development][development] · [Examples][examples].
- [Maintenance](../maintainers/README.md) ·
  [Releases](../maintainers/maintenance.md) ·
  [Publishing](../maintainers/packages.md) ·
  [Community](../maintainers/community.md).

This wiki documents **AgentDevKit** and is not copied to the project that
receives the kit, which uses the
[templates](../../.pbai4devs/templates/README.md) for its own documents. The
README, this index and the guides are in
[Brazilian Portuguese][reading-pt], [English][reading-en] and
[Spanish][reading-es]; the other documents, in Portuguese only. The language
saved in the CLI guides the tool's messages and how the agents communicate.

[Back to the project](../../README.en.md)

[install]: guides/installation.md#what-stays-in-the-project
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
