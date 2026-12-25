---
description: "Types of resources, shared sources and maintenance cycle."
language: en
---

# Shared resources

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Edit the source in `.pbai4devs`. The client folders contain references and
discovery metadata; editing a generated copy creates a divergence.
The `.pbai4devs/catalog.json` catalog lets you find resources by type.
The hub stays complete even with few clients selected. Only the necessary
pointers are generated; check or change the selection with `agents` in the
[CLI](cli.md). Shared folders can serve more than one client.

## Choose the right type

The paths below are relative to `.pbai4devs/`.

| Type | Responsibility | Source | Example |
| --- | --- | --- | --- |
| Skill | Procedure and decisions. | `skills/<group>/<name>/SKILL.md` | [criar-spec][ex-spec] gathers open questions and criteria. |
| Rule | Convention applied to a context. | `rules/<name>/RULE.md` | [qualidade][ex-quality] guides the care taken in a delivery. |
| Command | Entry point of a use case. | `commands/<name>/COMMAND.md` | [validar-entrega][ex-validar] gathers the proof. |
| Agent | Responsible for a task. | `agents/<name>/AGENT.md` | [revisor][reviewer] examines the change read-only. |
| Template | Base to fill in. | `templates/<name>/TEMPLATE.md` | [spec][ex-spec-template] for an increment. |
| Tool | Configuration and entry point of a CLI. | `tools/<name>/TOOL.json` | [agent-browser][ex-browser] exercises a web interface. |
| Script | Reusable executable automation. | `scripts/<name>/SCRIPT.mjs` | [sincronizar-agentes][ex-sync] recreates the pointers. |

The [installed guide][start] helps you choose by intent. If the client does not
show a command or profile, ask the agent to read the source in `.pbai4devs` and
follow the instructions relevant to the request.

A skill explains how to decide; a script performs the operation. A command
routes to these sources, without repeating their instructions. A rule keeps a
recurring convention; an agent defines who reviews or performs a given role.

A skill can guide the use of other skills, commands and agents. It is the AI
client that makes these calls, within the available tools and permissions.
A workflow is the sequence of steps and deliveries described in the command; it
does not need to be another type of file or a background schedule.

The main agent gathers results and keeps the context. When a client does not
allow nested delegation, the specialist hands the next step back to the main
agent. Markdown and links do not create processes or run code by themselves.

## Specialists and collaboration

The [available profiles](../../../.pbai4devs/agents/README.md)
(in Portuguese) cover
architecture, backend, frontend, QA, validation, security, performance and
review; the table there says what each one delivers.

Use only the profiles relevant to the task and to the project's phase. When the
client allows it, distribute independent tasks among subagents, each with files
that only it writes, explicit dependencies and expected evidence. The main agent
integrates the results. Without delegation, work sequentially and report what
had no independent review; links do not guarantee automatic execution.

## Create or evolve

Start with [criar-recurso][recurso] to find a workflow that already exists.
Use the specific creator when you know the type:

- [criar-skill][skill]: reusable procedure.
- [criar-regra][regra]: convention with a defined context and activation.
- [criar-comando][comando]: use case and routing.
- [criar-agente][agente]: specialized profile, such as read-only review.

```text
Use criar-skill to guide the review of API contracts.
Check whether something equivalent exists, gather the open questions and
propose a concise source.
Reuse existing scripts and tools; do not copy instructions into the clients.
```

Define the purpose, input, output, prerequisites and what proves completion.
State who receives the output and in which situation. A command can reuse
several skills and a profile can contribute to different workflows. Tools
use their `SCRIPT.mjs` to delegate to the common installer.
Gather the open questions before making decisions. Optional details can live in
nearby references; the main file must stay easy to find.

## Metadata and formats

Markdown files use YAML frontmatter and one H1. Skills need `name` and
`description`. Rules define `trigger`: `always_on`, `model_decision`, `glob`
or `manual`; `glob` requires `globs`, and a model decision requires a useful
description.

Client-specific metadata goes in YAML next to the source, as in
`agents/revisor/claude.yaml`. The manifest records that it was applied. To
evolve the AgentDevKit adapters, edit `templates/clients/ADAPTERS.json` in the
hub. Check the [compatibility list][compatibilidade] before promising
discovery.

Grouping varies with the format the client actually supports.
A correct reference does not prove that the application loaded it automatically.
Do not use symlinks in place of the Markdown pointers.

## Synchronize and check

After changing a source, use the [CLI](cli.md) at the root of the installed
project:

```sh
npx @pathbit/agentdevkit sync --dry-run --json
npx @pathbit/agentdevkit sync
npx @pathbit/agentdevkit sync --check
node .pbai4devs/scripts/verificar-recursos/SCRIPT.mjs
```

Use the same package, version and registry as the installation and review the
plan before applying. The CLI recalculates the manifest, including when a native
YAML file was created or changed; the
[direct script](../../../.pbai4devs/scripts/sincronizar-agentes/README.md)
reuses the existing manifest. The installed manifest respects the chosen
clients: to repair resources, change the selection through the CLI instead of
replacing it with a list of all clients. `--force` asks for repair only on
eligible managed paths; if there is a conflict, check the ownership, the scope
and the preserved files in
[conflicts and backups](troubleshooting.md#conflicts-and-backups).

Claude rules with `manual` and `model_decision` stay in the source to be read
explicitly. For `glob`, configure `claude.yaml` with explicit `paths`; a glob
from another client is not treated as equivalent. When Claude is deselected,
old rules are preserved, and `doctor`, `sync --check` and the
`sincronizar-agentes` script with `--check` warn that they may still be active.

Do not edit or commit `catalog.json`, `skills.json`, `rules.json` or
`agents.json`: they are local derived files. Native settings and project
documents must not be replaced by copies of these indexes.
In an existing installation, `verificar-recursos` checks the hub and the
recorded derived files, without requiring frontmatter in the project's
human-written documents.

## What stays outside the mirrors

Only the four agentic types have pointers: skills, rules, commands and agents.
Templates, scripts, tools, tests, state and guides stay in the source.
Tool downloads and [external skills][externas] stay local and ignored.
Test code and the fixtures it needs are sources that can be versioned; results
are not. See the [ignore templates][ignore] and check with Git that the change
neither hid files that are needed nor included artifacts. Keep a concise README
when you create a top-level folder in the hub.

**[ Next step ]** Choose the creator, edit the source and use sync/check.
For real proof, see [tools and tests](tools-and-testing.md).

[recurso]: ../../../.pbai4devs/skills/projeto/criar-recurso/SKILL.md
[skill]: ../../../.pbai4devs/skills/projeto/criar-skill/SKILL.md
[regra]: ../../../.pbai4devs/skills/projeto/criar-regra/SKILL.md
[comando]: ../../../.pbai4devs/skills/projeto/criar-comando/SKILL.md
[agente]: ../../../.pbai4devs/skills/projeto/criar-agente/SKILL.md
[compatibilidade]: ../../../.pbai4devs/COMPATIBILIDADE.md
[externas]: ../../../.pbai4devs/external-skills/README.md
[ignore]: ../../../.pbai4devs/templates/gitignore/TEMPLATE.md
[reviewer]: ../../../.pbai4devs/agents/revisor/AGENT.md

[ex-spec]: ../../../.pbai4devs/skills/specs/criar-spec/SKILL.md
[ex-quality]: ../../../.pbai4devs/rules/qualidade/RULE.md
[ex-validar]: ../../../.pbai4devs/commands/validar-entrega/COMMAND.md
[ex-spec-template]: ../../../.pbai4devs/templates/spec/TEMPLATE.md
[ex-browser]: ../../../.pbai4devs/tools/agent-browser/README.md
[ex-sync]: ../../../.pbai4devs/scripts/sincronizar-agentes/README.md
[start]: ../../../.pbai4devs/INSTRUCTIONS.md

[reading-pt]: ../../guides/resources.md
[reading-en]: resources.md
[reading-es]: ../../es/guides/resources.md
