---
description: "Types of resources, shared sources and maintenance cycle."
language: en
---

# Shared resources

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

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
| Skill | Procedure and decisions. | `skills/<group>/<name>/SKILL.md` | [create-spec][ex-spec] gathers open questions and criteria. |
| Rule | Convention applied to a context. | `rules/<name>/RULE.md` | [quality][ex-quality] guides the care taken in a delivery. |
| Command | Entry point of a use case. | `commands/<name>/COMMAND.md` | [validate-delivery][ex-validate] gathers the proof. |
| Agent | Responsible for a task. | `agents/<name>/AGENT.md` | [reviewer][reviewer] examines the change read-only. |
| Template | Base to fill in. | `templates/<name>/TEMPLATE.md` | [spec][ex-spec-template] for an increment. |
| Tool | Configuration and entry point of a CLI. | `tools/<name>/TOOL.json` | [agent-browser][ex-browser] exercises a web interface. |
| Script | Reusable executable automation. | `scripts/<name>/SCRIPT.mjs` | [sync-agents][ex-sync] recreates the pointers. |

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

The [available profiles](../../.pbai4devs/agents/README.md)
cover
architecture, backend, frontend, QA, validation, security, performance and
review; the table there says what each one delivers.

Use only the profiles relevant to the task and to the project's phase. When the
client allows it, distribute independent tasks among subagents, each with files
that only it writes, explicit dependencies and expected evidence. The main agent
integrates the results. Without delegation, work sequentially and report what
had no independent review; links do not guarantee automatic execution.

## Create or evolve

Start with [create-resource][resource] to find a workflow that already exists.
Use the specific creator when you know the type:

- [create-skill][skill]: reusable procedure.
- [create-rule][rule]: convention with a defined context and activation.
- [create-command][command]: use case and routing.
- [create-agent][agent]: specialized profile, such as read-only review.

```text
Use create-skill to guide the review of API contracts.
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

To change an adapter, edit `templates/clients/ADAPTERS.json` in the hub.
Check [compatibility][compatibility] for discovery support.

Grouping varies with the format the client actually supports.
A correct reference does not prove that the application loaded it automatically.
Do not use symlinks in place of the Markdown pointers.

### A read-only reviewer

Each of the 11 profiles has one source. This example shortens the
description in [`agents/reviewer/AGENT.md`][reviewer]. Give the reviewer
the diff or files to inspect. It can read and search them without running
`git diff` itself.

```markdown
---
name: reviewer
description: Use after code changes to review correctness, security and tests.
tools: Read, Grep, Glob
disallowedTools: Bash, Edit, Write, NotebookEdit
model: sonnet
color: blue
---

# Reviewer

You are a senior code reviewer. Review the supplied changes without editing
files or running commands. Prioritize defects by impact, cite the file and line,
and explain how to verify each finding.
```

The YAML header names the agent, describes when to delegate and sets the
Claude tools, restrictions, model and color. Only the implementer preloads
`implement-spec` through `skills: [implement-spec]`.

After the H1, leave a blank line. In up to 500 plain-text characters, state
the role, limits and expected output. Keep Markdown and links out of this
paragraph. Put the detailed procedure and links to skills in the following
paragraphs. With Claude selected, sync writes the opening paragraph and a
link to the source in `.claude/agents/reviewer.md`.

If you already maintain `claude.yaml` next to `AGENT.md`, its entire header
takes priority. Review its permissions separately. The kit ships these 11
profiles without that override. Other clients use their own YAML files
where available. Generic references include only `name` and `description`
in the header.

New installations use the Markdown header. When updating a project that
recorded a separate `claude.yaml`, the kit refreshes an unmodified file
from the packaged header and restores a missing one. This keeps tool
limits in place even for an older, customized `AGENT.md`. A team's edited
YAML stays in place and takes priority over the Markdown header.

Hooks are optional. The kit does not enable them automatically. Review a
hook before you configure it explicitly. To inspect `claudeHooks` offline
without running hooks or probing Docker, run this from the project root.

```sh
node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs --no-docker-probe
```

## Synchronize and check

After changing a source, use the [CLI](cli.md) at the root of the installed
project:

```sh
npx @pathbit/agentdevkit sync --dry-run --json
npx @pathbit/agentdevkit sync
npx @pathbit/agentdevkit sync --check
node .pbai4devs/scripts/check-resources/SCRIPT.mjs
```

Use the same package, version and registry as the installation and review the
plan before applying. The CLI recalculates the manifest, including when a native
YAML file was created or changed; the
[direct script](../../.pbai4devs/scripts/sync-agents/README.md)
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
`sync-agents` script with `--check` warn that they may still be active.

Do not edit or commit `catalog.json`, `skills.json`, `rules.json` or
`agents.json`: they are local derived files. Native settings and project
documents must not be replaced by copies of these indexes.
In an existing installation, `check-resources` checks the hub and the
recorded derived files, without requiring frontmatter in the project's
human-written documents.

## What stays outside the mirrors

Only the four agentic types have pointers: skills, rules, commands and agents.
Templates, scripts, tools, tests, state and guides stay in the source.
Tool downloads and [external skills][external-skills] stay local and ignored.
Test code and the fixtures it needs are sources that can be versioned; results
are not. See the [ignore templates][ignore] and check with Git that the change
neither hid files that are needed nor included artifacts. Keep a concise README
when you create a top-level folder in the hub.

**[ Next step ]** Choose the creator, edit the source and use sync/check.
For real proof, see [tools and tests](tools-and-testing.md).

[resource]: ../../.pbai4devs/skills/project/create-resource/SKILL.md
[skill]: ../../.pbai4devs/skills/project/create-skill/SKILL.md
[rule]: ../../.pbai4devs/skills/project/create-rule/SKILL.md
[command]: ../../.pbai4devs/skills/project/create-command/SKILL.md
[agent]: ../../.pbai4devs/skills/project/create-agent/SKILL.md
[compatibility]: ../../.pbai4devs/COMPATIBILITY.md
[external-skills]: ../../.pbai4devs/external-skills/README.md
[ignore]: ../../.pbai4devs/templates/gitignore/TEMPLATE.md
[reviewer]: ../../.pbai4devs/agents/reviewer/AGENT.md

[ex-spec]: ../../.pbai4devs/skills/specs/create-spec/SKILL.md
[ex-quality]: ../../.pbai4devs/rules/quality/RULE.md
[ex-validate]: ../../.pbai4devs/commands/validate-delivery/COMMAND.md
[ex-spec-template]: ../../.pbai4devs/templates/spec/TEMPLATE.md
[ex-browser]: ../../.pbai4devs/tools/agent-browser/README.md
[ex-sync]: ../../.pbai4devs/scripts/sync-agents/README.md
[start]: ../../.pbai4devs/INSTRUCTIONS.md

[reading-en]: resources.md
[reading-pt]: ../pt-BR/guides/resources.md
[reading-es]: ../es/guides/resources.md
