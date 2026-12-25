---
description: "From kit preparation to implementation and review of a delivery."
language: en
---

# Workflow

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Installing AgentDevKit prepares the instructions and templates. The workflow
starts from your goal and from the decisions the project has already recorded.

## 1. Identify the situation

Choose the clients you use during [installation](installation.md). In the chat
of a desktop agent, say which clients you want to prepare. At the root of the
installed project, with Git, check the kit and look up the next stage:

```console
npx @pathbit/agentdevkit doctor
npx @pathbit/agentdevkit sync --check
npx @pathbit/agentdevkit next
```

`next` uses the state it finds to suggest an action. In the AI client, ask the
agent to read `AGENTS.md` and follow the skill indicated for your goal.
The inventory shows the declared files and states. Approval depends on the
corresponding decisions and evidence. [CLI reference](cli.md)

Without `--intent`, `next` reads the state to choose the workflow; for a new
feature, use `next --intent product`. After product and design, it uses the
roadmap and spec paths recorded in the state and only points to a spec when the
roadmap has a single open `[ ]` or in-progress `[-]` reference. With more than
one spec, a closed delivery, a missing link or an ambiguous reading, it points
to a review of the roadmap. A declared status does not prove approval: the
skill checks decisions and evidence, and `implementar-spec` checks the plan
before moving on to the technical setup. With a truncated inventory or warnings
in the documentation inventory (invalid paths, read errors, symbolic links not
followed), `next` points to a manual inspection, without choosing a phase or
assuming that the project is empty. Folders beyond the sixth level do not
truncate the inventory: `next` chooses the stage and names the first folder
that was left unread.

| Situation | Starting command or resource |
| --- | --- |
| Only prepare the agents | `init --purpose agents`. |
| New project, no decisions yet | `next --intent product` · [configurar-projeto][configurar]. |
| Existing application that needs to run | `next --intent run` · [preparar-dev][preparar]. |
| System in use that needs to be documented | `next --intent document` · [documentar-legado][legado]. |
| Evolve a project | `next --intent product` with the documents already adopted. |
| Inventory the environment and the project before running | The [diagnosticar][diagnose] command. |
| Deliver an increment through commands | [planejar-entrega][plan] → [implementar-entrega][implement] → [validar-entrega][validar] → [revisar-entrega][revisao]. |
| Audit security | [auditar-seguranca][audit] collects the local report; the auditor interprets it with [revisar-seguranca][security]. |
| Evolve the kit itself | [Resources guide](resources.md), then [sincronizar][sync-command] and [verificar-agentes][verify-agents]. |

The commands in the table use the `npx @pathbit/agentdevkit` prefix. To
inventory before installing, use `npx @pathbit/agentdevkit document`.
The [documentation guide][inventario] shows how to prove behaviors in the code
and in the tests and how to complete the existing documents.

## 2. Gather the questions at the start

Before creating documents, [inventory and read what exists](documentation.md).
Reuse the paths and fill in the gaps, without replacing anything with the
template. Gather the open questions that change the goal, scope, dependencies
or criteria. Use the answers already recorded by the user or by the project.
Choose the documents and the tools according to the goal of the request.

```text
Use configurar-projeto. First read the repository and gather the open questions.
For now I only want to prepare the agents; create no product or application.
```

When the product starts, agree on the document paths in the configuration
state. Do not assume that every project uses the same document folders.
The record is `.pbai4devs/state/configuracao/ESTADO.md`.

## 3. Define product and experience

[criar-prd][prd] defines the problem, audience, scope, limits and expected
success. [criar-ux-ui][ux] defines journeys and interface. When UX/UI does not
apply, record the justification and its approval; a missing file does not mean
approval. The templates are filled in with real answers.

Each document starts as a draft. A material change requires reviewing its
approval and the impact on the dependent documents.

## 4. Approve the technical design

[criar-design-doc][design] uses the approved product to define architecture,
technology, integrations, risks and alternatives. This stage records decisions;
it must not start the application before the necessary work is approved.

[gerenciar-roadmap][roadmap] organizes increments, dependencies and releases.
Do not invent dates or future features to fill in the plan.

## 5. Create an executable spec

[criar-spec][spec] requires an approved PRD and design and an approved or
justified UX/UI. The spec bounds one increment and links its criteria, such as
`AC-001`, to the planned proofs: method, prerequisite, assertion and local
evidence.

```text
Use criar-spec for this increment. Gather the open questions before writing.
Link the existing documents and define how to prove each acceptance criterion.
```

## 6. Approve the plan before implementing

[implementar-spec][implementar] starts by reading and planning: it examines the
spec, the code, the dependencies and the remaining open questions. It presents
tasks, decisions, risks and verification, and waits for the necessary approval
of the plan.

Once the plan is approved, complete whatever technical setup is missing using
the decisions already approved. Mark the setup as complete only with proof.
Implement the scope of the spec; do not bring forward features from future
cycles.

## 7. Prove and review the delivery

Use [verificar-trabalho][verificar] to run the relevant proofs.
Test code and fixtures are versioned; reports and captures go in
`.agent-tests/<reference>/<run>/`. The kit does not change the project's
`.gitignore`: add `/.agent-tests/` to the ignore rules before the first
commit and confirm with `git check-ignore -v .agent-tests/x`. The
`artifact-unprotected` warning from `doctor` does not block and stays listed
while another artifact, or a subfolder, has no rule.

[atualizar-documentacao][documentacao] keeps the affected documents consistent.
The [revisar-entrega command][revisao] brings together criteria, evidence and
independent review. Its flow is `prepare` → review → `seal` → `check`.
A criterion without proof, a failure or a pending review prevents the delivery
from being completed.

## In an existing project

In the folder where the kit is installed, ask where to start.

```console
npx @pathbit/agentdevkit next --intent run
```

In a monorepo with a shared installation, start at the root and tell the agent
which module; if the module has its own kit, pass its folder with `--target`.
The lookup only reads files and shows up to six paths to check, such as READMEs,
manifests, Compose, Dockerfiles and Makefiles. A project with only Compose or
declared tasks can already be given the `preparar-dev` skill. You choose and
run the project's command.

Read the README and the files indicated, such as Compose or the Makefile. If
the project uses a convention of its own, confirm the startup command with the
team. Give the module and those files to the agent along with the request.

```text
I want to run the reports module. Read AGENTS.md and the README.
Show the startup command and how to check that it came up.
```

Preserve the real data, lockfiles, settings and commands. For a functional
change, define the scope and the acceptance criteria before implementing.

**[ Next step ]** Run `next` and use the skill it indicates, preserving the
existing decisions. See [resources](resources.md) if a workflow is missing.

[configurar]: ../../../.pbai4devs/skills/projeto/configurar-projeto/SKILL.md
[preparar]: ../../../.pbai4devs/skills/projeto/preparar-dev/SKILL.md
[prd]: ../../../.pbai4devs/skills/produto/criar-prd/SKILL.md
[ux]: ../../../.pbai4devs/skills/produto/criar-ux-ui/SKILL.md
[design]: ../../../.pbai4devs/skills/produto/criar-design-doc/SKILL.md
[roadmap]: ../../../.pbai4devs/skills/specs/gerenciar-roadmap/SKILL.md
[spec]: ../../../.pbai4devs/skills/specs/criar-spec/SKILL.md
[implementar]: ../../../.pbai4devs/skills/specs/implementar-spec/SKILL.md
[verificar]: ../../../.pbai4devs/skills/projeto/verificar-trabalho/SKILL.md
[documentacao]: ../../../.pbai4devs/skills/projeto/atualizar-documentacao/SKILL.md
[inventario]: documentation.md#document-a-system-in-use
[legado]: ../../../.pbai4devs/commands/documentar-legado/COMMAND.md
[revisao]: ../../../.pbai4devs/commands/revisar-entrega/COMMAND.md

[diagnose]: ../../../.pbai4devs/commands/diagnosticar/COMMAND.md
[plan]: ../../../.pbai4devs/commands/planejar-entrega/COMMAND.md
[implement]: ../../../.pbai4devs/commands/implementar-entrega/COMMAND.md
[validar]: ../../../.pbai4devs/commands/validar-entrega/COMMAND.md
[audit]: ../../../.pbai4devs/commands/auditar-seguranca/COMMAND.md
[security]: ../../../.pbai4devs/skills/seguranca/revisar-seguranca/SKILL.md
[sync-command]: ../../../.pbai4devs/commands/sincronizar/COMMAND.md
[verify-agents]: ../../../.pbai4devs/commands/verificar-agentes/COMMAND.md

[reading-pt]: ../../guides/workflow.md
[reading-en]: workflow.md
[reading-es]: ../../es/guides/workflow.md
