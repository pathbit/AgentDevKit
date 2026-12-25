---
description: "Types of resources, shared sources and maintenance cycle."
language: en
---

# Shared resources

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Edit source at `.pbai4devs`. Client folders contain discovery references and
metadata; editing a generated copy creates divergence. The catalog
`.pbai4devs/catalog.json` allows you to find features by type. The hub remains
complete even with few selected clients. Only necessary notes are generated; see
or change the selection with `agents` ed [CLI](cli.md)Shared folders can serve
more than one client.

## Choose the right type

The paths below are related to `.pbai4devs/`.

| Type | Responsibility | Source | Example |
| --- | --- | --- | --- |
| Skill | Procedure and decisions. | `skills/<grupo>/<nome>/SKILL.md` | [criar-spec][ex-spec] gathers questions and criteria. |
| Rule | Convention applied to a context. | `rules/<nome>/RULE.md` | [qualidade][ex-quality] guides delivery care. |
| Command | Entry point of a use case. | `commands/<nome>/COMMAND.md` | [validar-entrega][ex-validar] gathers the evidence. |
| Agent | Responsible for a task. | `agents/<nome>/AGENT.md` | [revisor][reviewer] examines the change read-only. |
| Template | Base to fill in. | `templates/<nome>/TEMPLATE.md` | [spec][ex-spec-template] of an increment. |
| Tool | Configuration and entry point of a CLI. | `tools/<nome>/TOOL.json` | [agent-browser][ex-browser] exercises a web interface. |
| Script | Reusable executable automation. | `scripts/<nome>/SCRIPT.mjs` | [sincronizar-agentes][ex-sync] recreates the references. |

The [installed guide][start] helps you choose by intent. If the client does not
show a command or profile, ask the agent to read the source in `.pbai4devs` and
follow the instructions relevant to the request.

A skill explains how to decide; a script executes the operation. A command
forwards to these sources without repeating its instructions. A rule maintains a
recurring convention; an agent defines who reviews or executes a particular
role.

A skill can guide the use of other skills, commands, and agents. Those who make
these calls are the AI client, within the available tools and permissions. A
workflow is the sequence of steps and deliveries described in the command; it
does not need to be another type of file or a background schedule.

The main agent gathers results and maintains the context. When a client does not
allow nested delegation, the expert returns the next step to the main one.
Markdown and links do not create processes or execute code alone.

## Experts and collaboration

The [available profiles](../../../.pbai4devs/agents/README.md) (in Portuguese)
cover architecture, backend, frontend, QA, validation, security, performance and
review; the table there says what each one delivers.

Use only the profiles relevant to the task and project phase. When the client
allows, distribute independent tasks among subagents with unique writing files,
explicit dependencies and expected evidence. The main one integrates the
results. Without delegation, run sequentially and report what has not been
independently reviewed; links do not guarantee automatic execution.

## Create or evolve

Start with [create-resource][recurso] to locate an existing stream. Use the
specific creator when you know the type:

- [create-skill][skill]: reusable procedure.
- [create-rule][regra]: Convention with defined context and activation.
- [create-command][comando]: case of use and referral.
- [create-agent][agente]: specialized profile, such as reading review.

```text
Use criar-skill para orientar a revisão de contratos de API.
Confira se há algo equivalente, reúna dúvidas e proponha uma fonte concisa.
Reutilize scripts e ferramentas existentes; não copie instruções nos clientes.
```

Set purpose, input, output, prerequisites and what proves completion. Specify
who gets the output and in what situation. A command can reuse multiple skills
and a profile can contribute in different streams. Tools use your `SCRIPT.mjs`
to delegate to the common installer. Gather questions before making decisions.
Optional details can be found in nearby references; the main file should remain
easy to find.

## Metadata and formats

Markdown uses frontmatter YAML and a H1. Skills need `name` e `description`.
Rules define `trigger`: `always_on`, `model_decision`, `glob` or `manual`;
`glob` requires `globs`, and model decision requires useful description.

Customer-specific metadata stay in YAML next to the source, as
`agents/revisor/claude.yaml`. The manifest records its application. To evolve
AgentDevKit adapters, edit `templates/clients/ADAPTERS.json` no hub.
[compatibility][compatibilidade] before you promise to find out.

The grouping varies according to the format actually supported by the client. A
correct reference does not prove that the application loaded it automatically.
Do not use symlinks to replace Markdown notes.

## Synchronize and check

After changing a font, use the [CLI](cli.md) at the root of the installed
project:

```sh
npx @pathbit/agentdevkit sync --dry-run --json
npx @pathbit/agentdevkit sync
npx @pathbit/agentdevkit sync --check
node .pbai4devs/scripts/verificar-recursos/SCRIPT.mjs
```

Use the same package, version and registry as the installation and review the
plan before applying. The CLI recalculates the manifest, including when a native
YAML was created or changed; the
[direct script](../../../.pbai4devs/scripts/sincronizar-agentes/README.md)
reuses the existing manifest. The installed manifest respects the chosen
clients: to repair resources, change the selection through the CLI instead of
replacing it with a list of all clients. `--force` asks for repair only on
eligible managed paths; with a conflict, check ownership, scope and the
preserved files in
[conflicts and backups](troubleshooting.md#conflicts-and-backups).

Claude rules with `manual` and `model_decision` stay in the source for explicit
reading. For `glob`, configure `claude.yaml` with explicit `paths`; a glob from
another client is not treated as equivalent. When Claude is deselected, old
rules are kept, and `doctor` and both checks warn that they may still be active.

Do not edit or edit `catalog.json`, `skills.json`, `rules.json` or
`agents.json`: are local derivatives. Native settings and project documents
should not be replaced by copies of these indexes. In an existing installation,
`verificar-recursos` confers the hub and the registered leads, without requiring
frontmatter in the human documents of the project.

## What remains outside the mirrors

Only the four agentic types have references: skills, rules, commands and agents.
Templates, scripts, tools, tests, state and guides stay in the source. Tool
downloads and [external skills][externas] stay local and ignored. Test code and
the fixtures it needs are versionable sources; results are not. See the
[ignore templates][ignore] and check with Git that the change did not hide
needed files or include artifacts. Keep a concise README when you create a
top-level folder in the hub.

**[ Next step ]** Choose the creator, edit the font and use sync/check. For real
proofs, see [tools and tests](tools-and-testing.md).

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
